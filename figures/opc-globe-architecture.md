# OPC Globe 平台架构图

展示 OPC Globe 平台的分层架构：前端层（Next.js App Router + 组件）、API 层、可插拔数据层、服务层及外部依赖关系。

```mermaid
flowchart TB
    subgraph 外部依赖["🔧 外部依赖"]
        direction LR
        globegl["react-globe.gl"]
        threejs["Three.js"]
        socketio["Socket.IO"]
        claudeapi["Claude API"]
        framer["Framer Motion"]
    end

    subgraph 前端层["📱 前端层 — Next.js App Router"]
        direction TB
        subgraph 页面["页面入口"]
            layout["layout.tsx<br/>全局布局 + 主题"]
            page["page.tsx<br/>首页组装"]
        end
        subgraph 组件["组件层 Components/"]
            globe["Globe/<br/>GlobeWrapper + GlobeScene<br/>+ useRealtimeData"]
            dashboard["Dashboard/<br/>StatsCounter + RecentList<br/>+ CategoryFilter + Header"]
            chat["Chat/<br/>GlobeChat 对话面板"]
            ui["ui/<br/>通用 UI 组件"]
        end
        layout --> page
        page --> globe
        page --> dashboard
        page --> chat
    end

    subgraph API层["🌐 API 层 — Route Handlers"]
        direction LR
        apiRegister["api/register<br/>注册事件"]
        apiStats["api/stats<br/>统计数据"]
        apiSimulate["api/simulate<br/>批量模拟"]
        apiChat["api/chat<br/>AI 对话"]
    end

    subgraph 数据层["💾 数据层 — 可插拔架构"]
        dataInterface["DataService 接口<br/>lib/dataService.ts"]
        subgraph 实现["具体实现"]
            direction LR
            localDS["LocalDataService<br/>内存存储 + 种子数据"]
            remoteDS["RemoteDataService<br/>PostgreSQL + Redis<br/>（未来扩展）"]
        end
        dataInterface --> localDS
        dataInterface -.->|未来| remoteDS
    end

    subgraph 服务层["⚙️ 服务层 — Services/"]
        direction LR
        eventBus["eventBus.ts<br/>事件总线<br/>（未来接 Redis Pub/Sub）"]
        geoService["geoService.ts<br/>地理定位服务"]
    end

    subgraph 数据源["📊 数据源"]
        seedData["seedData.ts<br/>城市数据库 + 赛道分类<br/>+ 项目名生成器"]
        types["types.ts<br/>核心类型定义"]
    end

    %% 前端 → API
    globe -->|实时数据| dataInterface
    chat -->|发送消息| apiChat
    page -->|获取统计| apiStats

    %% API → 数据层
    apiRegister --> dataInterface
    apiStats --> dataInterface
    apiSimulate --> dataInterface
    apiChat -->|有 Key| claudeapi
    apiChat -->|无 Key| dataInterface

    %% 数据层 → 服务层
    localDS --> seedData
    localDS --> eventBus
    dataInterface --> geoService

    %% 外部依赖连接
    globe --> globegl
    globegl --> threejs
    globe --> framer
    dashboard --> framer
    chat --> socketio

    %% 样式
    classDef frontLayer fill:#1e3a5f,stroke:#3b82f6,stroke-width:2px,color:#e0f2fe
    classDef apiLayer fill:#1e3f2f,stroke:#10b981,stroke-width:2px,color:#d1fae5
    classDef dataLayer fill:#3f1e5f,stroke:#8b5cf6,stroke-width:2px,color:#ede9fe
    classDef serviceLayer fill:#3f2e1e,stroke:#f59e0b,stroke-width:2px,color:#fef3c7
    classDef extLayer fill:#1e1e1e,stroke:#6b7280,stroke-width:1px,color:#d1d5db

    class layout,page frontLayer
    class globe,dashboard,chat,ui frontLayer
    class apiRegister,apiStats,apiSimulate,apiChat apiLayer
    class dataInterface,localDS,remoteDS dataLayer
    class eventBus,geoService serviceLayer
    class seedData,types serviceLayer
    class globegl,threejs,socketio,claudeapi,framer extLayer
```
