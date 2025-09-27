
-- 插入默认管理员用户
INSERT INTO users (email, password_hash, username, status, referral_code, balance, commission_balance) 
VALUES ('admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'admin', 1, 'ADMIN2024', 0, 0);

-- 插入默认套餐
INSERT INTO plans (name, description, price, duration_days, traffic_gb, device_limit, sort_order, is_active) VALUES
('月度套餐', '30天有效期，100GB流量，3台设备', 29.99, 30, 100, 3, 1, 1),
('季度套餐', '90天有效期，300GB流量，3台设备', 79.99, 90, 300, 3, 2, 1),
('半年套餐', '180天有效期，600GB流量，5台设备', 149.99, 180, 600, 5, 3, 1),
('年度套餐', '365天有效期，1200GB流量，5台设备', 299.99, 365, 1200, 5, 4, 1);

-- 插入默认节点
INSERT INTO servers (name, host, port, protocol, method, password, country, city, load_balance, is_active) VALUES
('香港节点1', 'hk1.example.com', 443, 'ss', 'aes-256-cfb', 'password123', '香港', '香港', 100, 1),
('日本节点1', 'jp1.example.com', 443, 'ss', 'aes-256-cfb', 'password123', '日本', '东京', 100, 1),
('美国节点1', 'us1.example.com', 443, 'ss', 'aes-256-cfb', 'password123', '美国', '洛杉矶', 100, 1),
('新加坡节点1', 'sg1.example.com', 443, 'ss', 'aes-256-cfb', 'password123', '新加坡', '新加坡', 100, 1);

-- 插入系统设置
INSERT INTO settings (key, value, description) VALUES
('site_name', 'VPN销售管理系统', '网站名称'),
('site_description', '专业的VPN服务销售平台', '网站描述'),
('site_keywords', 'VPN,代理,科学上网,翻墙', '网站关键词'),
('site_logo', '/logo.png', '网站Logo'),
('site_favicon', '/favicon.ico', '网站图标'),
('contact_email', 'support@example.com', '联系邮箱'),
('contact_phone', '+86 