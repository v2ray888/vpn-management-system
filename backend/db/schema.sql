-- 用户表
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    username VARCHAR(100),
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    status TINYINT DEFAULT 1, -- 1:正常 0:禁用
    referrer_id INTEGER, -- 推荐人ID
    referral_code VARCHAR(20) UNIQUE, -- 推广码
    balance DECIMAL(10,2) DEFAULT 0, -- 账户余额
    commission_balance DECIMAL(10,2) DEFAULT 0, -- 佣金余额
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (referrer_id) REFERENCES users(id)
);

-- 用户订阅表
CREATE TABLE user_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    plan_id INTEGER NOT NULL,
    status TINYINT DEFAULT 1, -- 1:有效 0:过期 2:暂停
    start_date DATETIME NOT NULL,
    end_date DATETIME NOT NULL,
    traffic_used BIGINT DEFAULT 0, -- 已用流量(字节)
    traffic_total BIGINT NOT NULL, -- 总流量(字节)
    device_limit INTEGER DEFAULT 3, -- 设备数限制
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (plan_id) REFERENCES plans(id)
);

-- 套餐表
CREATE TABLE plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration_days INTEGER NOT NULL, -- 有效天数
    traffic_gb INTEGER NOT NULL, -- 流量GB
    device_limit INTEGER DEFAULT 3,
    sort_order INTEGER DEFAULT 0,
    is_active TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 服务器节点表
CREATE TABLE servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    host VARCHAR(255) NOT NULL,
    port INTEGER NOT NULL,
    protocol VARCHAR(20) NOT NULL, -- ss, v2ray, trojan, hysteria
    method VARCHAR(50), -- 加密方式
    password VARCHAR(255),
    uuid VARCHAR(255),
    path VARCHAR(255),
    country VARCHAR(50),
    city VARCHAR(50),
    load_balance INTEGER DEFAULT 0, -- 负载权重
    is_active TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 兑换码表
CREATE TABLE redemption_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code VARCHAR(50) UNIQUE NOT NULL,
    plan_id INTEGER NOT NULL,
    status TINYINT DEFAULT 0, -- 0:未使用 1:已使用 2:已过期
    used_by INTEGER, -- 使用者ID
    used_at DATETIME,
    expires_at DATETIME,
    created_by INTEGER NOT NULL, -- 创建者ID
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plan_id) REFERENCES plans(id),
    FOREIGN KEY (used_by) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 订单表
CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no VARCHAR(50) UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    plan_id INTEGER NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status TINYINT DEFAULT 0, -- 0:待支付 1:已支付 2:已取消 3:已退款
    payment_method VARCHAR(20), -- alipay, wechat, paypal
    payment_id VARCHAR(100), -- 第三方支付ID
    paid_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (plan_id) REFERENCES plans(id)
);

-- 推广佣金表
CREATE TABLE referral_commissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referrer_id INTEGER NOT NULL, -- 推荐人ID
    referee_id INTEGER NOT NULL, -- 被推荐人ID
    order_id INTEGER NOT NULL,
    commission_rate DECIMAL(5,2) NOT NULL, -- 佣金比例
    commission_amount DECIMAL(10,2) NOT NULL, -- 佣金金额
    status TINYINT DEFAULT 0, -- 0:待结算 1:已结算
    settled_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (referrer_id) REFERENCES users(id),
    FOREIGN KEY (referee_id) REFERENCES users(id),
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 系统设置表
CREATE TABLE settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_referral_code ON users(referral_code);
CREATE INDEX idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX idx_user_subscriptions_status ON user_subscriptions(status);
CREATE INDEX idx_plans_is_active ON plans(is_active);
CREATE INDEX idx_servers_is_active ON servers(is_active);
CREATE INDEX idx_redemption_codes_code ON redemption_codes(code);
CREATE INDEX idx_redemption_codes_status ON redemption_codes(status);
CREATE INDEX idx_orders_order_no ON orders(order_no);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_referral_commissions_referrer_id ON referral_commissions(referrer_id);
CREATE INDEX idx_referral_commissions_referee_id ON referral_commissions(referee_id);
CREATE INDEX idx_referral_commissions_status ON referral_commissions(status);