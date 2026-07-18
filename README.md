# 🚀 RedisWaitting

Redis Sorted Set을 활용한 **실시간 진입 대기열(Waiting Queue) 및 트래픽 제어 시스템**입니다.  
대규모 트래픽이 몰리는 상황에서 서비스 서버의 부하를 방지하고, 사용자에게 실시간으로 대기 순서 및 예상 대기 시간을 시각적으로 안내합니다.

---

## 📌 프로젝트 아키텍처

본 시스템은 사용자가 보호된 리소스(예: 예약 페이지)에 직접 접근하지 못하도록 차단하고, 대기열을 거쳐 순차적으로 진입하도록 제어합니다.

```mermaid
sequenceDiagram
    autonumber
    actor User as 사용자 (브라우저)
    participant Spring as Spring Boot 서버
    participant Redis as Redis 캐시
    participant DB as H2 데이터베이스

    User->>Spring: 회원가입 및 로그인 요청
    Spring->>DB: 사용자 정보 확인 및 인증
    DB-->>Spring: 인증 완료
    Spring-->>User: 로그인 완료 및 세션 부여

    Note over User, Redis: 진입 대기열 프로세스 시작
    User->>Spring: 대기열 진입 요청 (POST /queue/join)
    Spring->>Redis: ZSet(waiting:queue)에 타임스탬프로 이메일 등록
    Spring->>Redis: Hash(token:map)에 토큰-이메일 매핑 저장
    Spring-->>User: 대기열 토큰, 순위, 예상 시간 응답

    loop 3초마다 상태 폴링 (GET /queue/status)
        User->>Spring: 대기열 상태 확인 (토큰/이메일 전달)
        Spring->>Redis: allowed:queue 세트 멤버 여부 확인
        alt 아직 대기 중
            Spring->>Redis: waiting:queue 내 순위(Rank) 조회
            Spring-->>User: allowed=false, 현재 대기 순번 및 남은 시간 반환
        else 진입 허용됨
            Spring-->>User: allowed=true 반환 (세션에 QUEUE_PASS 설정)
        end
    end

    Note over Spring, Redis: 백엔드 스케줄러 (10초 주기)
    loop 10초마다 실행
        Spring->>Redis: allowed:queue 크기 확인 (Max 100)
        Spring->>Redis: waiting:queue 선두에서 N명 조회 (Batch 10)
        Spring->>Redis: allowed:queue로 이메일 이동 및 waiting:queue에서 제거
    end

    User->>Spring: 예약 페이지 접근 요청 (/booking)
    Spring->>User: 예약 화면 제공 (allowed=true 세션 확인 완료)
```

---

## 🛠️ 기술 스택

### **Backend**
- **Spring Boot 4.1.0**
- **Spring Security** (인증 및 인접 경로 접근 제어)
- **Spring Data Redis** (대기열 상태 관리)
- **Spring Data JPA** & **H2 Database** (인메모리 회원 관리)
- **Lombok** & **Gradle**

### **Frontend**
- **HTML5 / Vanilla CSS**
- **Vanilla JavaScript** (Fetch API 및 실시간 Polling 처리, SVG Circular Progress)

---

## 🗄️ Redis Key & 데이터 구조

시스템은 Redis의 서로 다른 데이터 구조들을 조합하여 효율적으로 대기열을 제어합니다.

| Key | Type | Description | Field / Member / Value | Score / Key |
| :--- | :--- | :--- | :--- | :--- |
| **`waiting:queue`** | **Sorted Set** | 대기자 목록 및 순서 관리 | `email` (사용자 식별자) | `System.currentTimeMillis()` (시간순 정렬) |
| **`allowed:queue`** | **Set** | 진입이 허용된 사용자 목록 | `email` | - |
| **`token:map`** | **Hash** | 대기 토큰 검증용 매핑 정보 | Field: `token` (UUID)<br>Value: `email` | - |

---

## ✨ 핵심 기능

1. **실시간 정렬 대기열 (Sorted Set)**
   - 대기열 진입 시 사용자의 이메일을 타임스탬프 스코어와 함께 `waiting:queue`에 적재하여 선입선출(FIFO) 순서를 완벽히 보장합니다.
2. **배치 기반 자동 진입 제어 (Scheduler)**
   - 백엔드의 [WaitingScheduler.java](file:///Users/choijaeyoung/Desktop/GitHub/RedisWaitting/src/main/java/com/example/rediswaitting/batch/WaitingScheduler.java)가 10초마다 활성화되어 진입 허용 풀(`allowed:queue`)의 여유 공간을 계산합니다.
   - 여유가 있을 때마다 대기열 상위 사용자들을 설정된 단위(Batch Size: 10명)로 차례대로 통과시킵니다. (최대 동시 진입 허용 수: 100명)
3. **프론트엔드 실시간 대기 안내 (Circular Progress)**
   - 프론트엔드 [entry.js](file:///Users/choijaeyoung/Desktop/GitHub/RedisWaitting/src/main/resources/static/entry.js)는 3초 주기로 상태를 폴링하여 실시간 대기 인원 및 남은 대기 시간을 계산합니다.
   - SVG 애니메이션 링을 통해 현재 진행률(%)을 시각적으로 구현하였습니다.
4. **접근 제어 및 이탈 처리**
   - 진입 허용 세트에 포함된 사용자 정보를 세션에 등록하고, 세션 검증을 통과한 유저만 최종 페이지인 `/booking`으로 리다이렉트합니다.
   - 사용자가 로그아웃하거나 명시적으로 대기열을 이탈하면 Redis 내의 모든 대기열 상태(`waiting:queue`, `allowed:queue`, `token:map`)에서 즉시 삭제하여 메모리를 최적화합니다.

---

## 📂 프로젝트 폴더 구조

```text
RedisWaitting/
├── src/
│   ├── main/
│   │   ├── java/com/example/rediswaitting/
│   │   │   ├── batch/
│   │   │   │   └── WaitingScheduler.java     # 주기적으로 대기자 진입 처리 (10초 주기)
│   │   │   ├── config/
│   │   │   │   ├── RedisConfig.java          # RedisTemplate 설정
│   │   │   │   └── SecurityConfig.java       # Spring Security 보안 및 권한 설정
│   │   │   ├── controller/
│   │   │   │   ├── PageController.java       # 정적 HTML 페이지 라우팅
│   │   │   │   ├── UserController.java       # 회원 관련 API
│   │   │   │   └── WaittingController.java   # 대기열 등록/상태 조회 API
│   │   │   ├── dto/
│   │   │   │   ├── QueueDto.java
│   │   │   │   └── UserSaveDto.java
│   │   │   ├── entity/
│   │   │   │   ├── User.java
│   │   │   │   ├── UserDetail.java
│   │   │   │   └── UserRole.java
│   │   │   ├── repository/
│   │   │   │   └── UserRepository.java
│   │   │   ├── service/
│   │   │   │   ├── AuthenticationService.java
│   │   │   │   ├── QueueService.java         # 대기열 핵심 로직 (진입, 상태 확인, 진입 허용 등)
│   │   │   │   ├── UserService.java
│   │   │   │   └── WaittingService.java
│   │   │   └── RedisWaittingApplication.java # 메인 스프링 부트 애플리케이션
│   │   └── resources/
│   │       ├── static/                       # 프론트엔드 리소스 (HTML, CSS, JS)
│   │       │   ├── booking.html              # 서비스 예약 페이지 (목표 지점)
│   │       │   ├── entry.html                # 대기 및 진입 대기열 진행 페이지
│   │       │   ├── entry.js
│   │       │   ├── index.html                # 로그인/회원가입 페이지
│   │       │   ├── index.js
│   │       │   └── style.css
│   │       └── application.properties        # 애플리케이션 구성 설정 (Redis 및 H2 DB)
└── build.gradle                              # 빌드 및 의존성 구성 파일
```

---

## 🔌 API 명세

### 1. 회원가입
- **Endpoint**: `POST /api/v1/auth/signup`
- **Request Body**:
  ```json
  {
    "userId": "test@email.com",
    "password": "password123",
    "name": "홍길동"
  }
  ```
- **Response**:
  ```json
  {
    "times": "2026-07-18T21:11:28"
  }
  ```

### 2. 로그인 (Spring Security)
- **Endpoint**: `POST /api/v1/auth/login` (Content-Type: `application/x-www-form-urlencoded`)
- **Request Parameters**: `username`, `password`
- **Response**:
  ```json
  {
    "success": true,
    "name": "홍길동",
    "username": "test@email.com"
  }
  ```

### 3. 대기열 진입
- **Endpoint**: `POST /api/v1/queue/join`
- **Request Body**:
  ```json
  {
    "email": "test@email.com"
  }
  ```
- **Response**:
  ```json
  {
    "token": "d741c9f4-18c7-4581-9b62-df21f7c0064f",
    "position": 1,
    "estimatedWaitTime": 2,
    "allowed": false
  }
  ```

### 4. 대기열 상태 조회 (Polling)
- **Endpoint**: `GET /api/v1/queue/status`
- **Request Query Parameters**:
  - `token`: `d741c9f4-18c7-4581-9b62-df21f7c0064f`
  - `email`: `test@email.com`
- **Response**:
  ```json
  {
    "token": "d741c9f4-18c7-4581-9b62-df21f7c0064f",
    "position": 0,
    "estimatedWaitTime": 0,
    "allowed": true
  }
  ```

### 5. 실시간 대기 통계 조회
- **Endpoint**: `GET /api/v1/queue/stats`
- **Response**:
  ```json
  {
    "waitingCount": 15,
    "estimatedWaitTime": 30
  }
  ```

### 6. 대기열 이탈 및 초기화
- **Endpoint**: `POST /api/v1/queue/clear`
- **Request Body**:
  ```json
  {
    "email": "test@email.com"
  }
  ```
- **Response**:
  ```json
  {
    "success": true
  }
  ```

---

## 🚀 설치 및 실행 방법

### **1. Redis 서버 실행**
본 애플리케이션은 Redis 커넥션이 활성화되어 있어야 정상 작동합니다.  
로컬 혹은 외부 Redis 서버 정보를 `src/main/resources/application.properties`에 기입합니다.
```properties
spring.data.redis.host=YOUR_REDIS_HOST
spring.data.redis.port=6379
spring.data.redis.password=YOUR_REDIS_PASSWORD
```

### **2. 프로젝트 빌드 및 실행**
터미널에서 아래 명령어를 실행하여 애플리케이션을 구동합니다.

```bash
# 빌드 진행
./gradlew build -x test

# 애플리케이션 실행
./gradlew bootRun
```

### **3. 접속 주소**
- H2 Console: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:testdb`, Username: `sa`)
- 애플리케이션 메인 홈: `http://localhost:8080/` (로그인 정보가 없으면 `/login`으로 리다이렉트됩니다.)
