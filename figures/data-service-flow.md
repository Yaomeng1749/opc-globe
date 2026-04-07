# OPC Globe 数据服务流图

展示 DataService 内部数据流转：种子数据模块 → LocalDataService 初始化/事件流/查询 → 外部组件消费。

```mermaid
flowchart TB
    subgraph seedModule["seedData.ts — 数据源模块"]
        direction LR
        chinaCities["CHINA_CITIES<br/>30+ 中国城市<br/>含经纬度/省份/等级"]
        globalCities["GLOBAL_CITIES<br/>15+ 海外城市<br/>含经纬度/国家/国旗"]
        categories["CATEGORIES<br/>6 大赛道<br/>含颜色/权重"]
        genName["generateProjectName<br/>按赛道生成<br/>真实感项目名"]
        genReg["generateRegistration<br/>加权随机城市+赛道<br/>70%中国/30%海外"]
    end

    subgraph factory["工厂模式"]
        createDS["createDataService()<br/>单例工厂函数"]
    end

    subgraph localDS["LocalDataService — 本地数据服务"]
        direction TB
        subgraph storage["内部存储"]
            events["events: RegistrationEvent[]<br/>所有注册事件"]
            listeners["listeners: Set<br/>回调函数集合"]
        end

        subgraph init["初始化"]
            fillHistory["填充 100 条历史记录<br/>时间戳分散在过去 24h"]
        end

        subgraph methods["接口方法"]
            direction LR
            startStream["startEventStream<br/>定时器驱动<br/>间隔 1.5~4s"]
            triggerReg["triggerRegistration<br/>创建单条事件"]
            onNewReg["onNewRegistration<br/>注册外部回调"]
            getRecent["getRecentRegistrations<br/>查询最近 N 条"]
            getStats["getStats<br/>统计汇总数据"]
        end
    end

    subgraph external["外部消费者"]
        direction LR
        globeComp["Globe 组件<br/>弧线 + 闪烁点"]
        dashComp["Dashboard 组件<br/>计数器 + 列表"]
        apiRoute["API 路由<br/>register/stats/simulate"]
    end

    %% 种子数据 → 生成器
    chinaCities -->|城市池| genReg
    globalCities -->|城市池| genReg
    categories -->|赛道权重| genReg
    genName -->|项目名| genReg

    %% 工厂 → 单例
    createDS -->|创建单例| localDS

    %% 初始化流程
    genReg -->|生成 100 条| fillHistory
    fillHistory -->|写入| events

    %% 事件流
    startStream -->|定时调用| genReg
    genReg -->|新事件| triggerReg
    triggerReg -->|追加| events
    triggerReg -->|广播| listeners

    %% 外部订阅
    onNewReg -->|注册回调| listeners

    %% 查询
    getRecent -->|读取| events
    getStats -->|聚合| events

    %% 外部消费
    listeners -->|实时推送| globeComp
    listeners -->|实时推送| dashComp
    getRecent -->|查询结果| dashComp
    getStats -->|统计结果| apiRoute
    triggerReg -->|API 触发| apiRoute

    %% 样式
    classDef seedStyle fill:#1a3a2a,stroke:#10b981,stroke-width:2px,color:#d1fae5
    classDef factoryStyle fill:#1a2a3a,stroke:#3b82f6,stroke-width:2px,color:#dbeafe
    classDef storageStyle fill:#2a1a3a,stroke:#8b5cf6,stroke-width:2px,color:#ede9fe
    classDef methodStyle fill:#1a2a3a,stroke:#3b82f6,stroke-width:2px,color:#dbeafe
    classDef externalStyle fill:#3a2a1a,stroke:#f59e0b,stroke-width:2px,color:#fef3c7

    class chinaCities,globalCities,categories,genName,genReg seedStyle
    class createDS factoryStyle
    class events,listeners storageStyle
    class fillHistory,startStream,triggerReg,onNewReg,getRecent,getStats methodStyle
    class globeComp,dashComp,apiRoute externalStyle
```
