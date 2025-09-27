# SSH密钥配置指南

本指南将帮助您配置SSH密钥，以便能够安全地连接到GitHub。

## Windows系统SSH配置

### 1. 检查是否已安装Git

```bash
git --version
```

如果未安装Git，请从 [Git官网](https://git-scm.com/download/win) 下载并安装。

### 2. 检查是否已有SSH密钥

打开PowerShell或命令提示符，运行以下命令：

```bash
# 检查.ssh目录是否存在
dir %USERPROFILE%\.ssh
```

如果看到 `id_rsa` 和 `id_rsa.pub` 文件，说明您已有SSH密钥，可以直接跳到步骤5。

### 3. 生成新的SSH密钥

```bash
# 生成SSH密钥
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"
```

请将 "your.email@example.com" 替换为您的实际邮箱。

在提示时：
1. 按 Enter 接受默认文件位置（通常是 `C:\Users\您的用户名\.ssh\id_rsa`）
2. 输入密码（可选，但推荐使用）
3. 确认密码

### 4. 启动SSH代理并添加密钥

```bash
# 启动SSH代理
start-ssh-agent.cmd

# 添加SSH私钥到代理
ssh-add %USERPROFILE%\.ssh\id_rsa
```

如果提示输入密码，请输入您在步骤3中设置的密码。

### 5. 获取SSH公钥

```bash
# 显示SSH公钥
type %USERPROFILE%\.ssh\id_rsa.pub
```

这将显示您的SSH公钥，以 "ssh-rsa" 开头，以您的邮箱结尾。

### 6. 将SSH公钥添加到GitHub

1. 登录 [GitHub](https://github.com/)
2. 点击右上角的头像，选择 "Settings"
3. 在左侧菜单中点击 "SSH and GPG keys"
4. 点击 "New SSH key"
5. 输入标题（例如："My Laptop"）
6. 将步骤5中显示的公钥全部复制并粘贴到 "Key" 文本框中
7. 点击 "Add SSH key"

### 7. 测试SSH连接

```bash
# 测试SSH连接
ssh -T git@github.com
```

如果看到类似以下的消息，说明连接成功：

```
Hi v2ray888! You've successfully authenticated, but GitHub does not provide shell access.
```

## Linux/Mac系统SSH配置

### 1. 检查是否已安装Git

```bash
git --version
```

如果未安装Git，请根据您的操作系统安装Git。

### 2. 检查是否已有SSH密钥

```bash
# 检查.ssh目录是否存在
ls -al ~/.ssh
```

如果看到 `id_rsa` 和 `id_rsa.pub` 文件，说明您已有SSH密钥，可以直接跳到步骤5。

### 3. 生成新的SSH密钥

```bash
# 生成SSH密钥
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"
```

请将 "your.email@example.com" 替换为您的实际邮箱。

在提示时：
1. 按 Enter 接受默认文件位置（通常是 `~/.ssh/id_rsa`）
2. 输入密码（可选，但推荐使用）
3. 确认密码

### 4. 启动SSH代理并添加密钥

```bash
# 启动SSH代理
eval "$(ssh-agent -s)"

# 添加SSH私钥到代理
ssh-add ~/.ssh/id_rsa
```

如果提示输入密码，请输入您在步骤3中设置的密码。

### 5. 获取SSH公钥

```bash
# 显示SSH公钥
cat ~/.ssh/id_rsa.pub
```

这将显示您的SSH公钥，以 "ssh-rsa" 开头，以您的邮箱结尾。

### 6. 将SSH公钥添加到GitHub

1. 登录 [GitHub](https://github.com/)
2. 点击右上角的头像，选择 "Settings"
3. 在左侧菜单中点击 "SSH and GPG keys"
4. 点击 "New SSH key"
5. 输入标题（例如："My Laptop"）
6. 将步骤5中显示的公钥全部复制并粘贴到 "Key" 文本框中
7. 点击 "Add SSH key"

### 7. 测试SSH连接

```bash
# 测试SSH连接
ssh -T git@github.com
```

如果看到类似以下的消息，说明连接成功：

```
Hi v2ray888! You've successfully authenticated, but GitHub does not provide shell access.
```

## 常见问题解决

### 问题1：SSH连接失败

**错误信息**：`Permission denied (publickey).`

**解决方案**：
1. 确保SSH公钥已正确添加到GitHub
2. 检查SSH私钥是否存在于正确的位置
3. 确保SSH私钥已添加到SSH代理
4. 检查SSH配置文件（如果有）

### 问题2：SSH代理未运行

**错误信息**：`Could not open a connection to your authentication agent.`

**解决方案**：
1. 启动SSH代理：
   - Windows: `start-ssh-agent.cmd`
   - Linux/Mac: `eval "$(ssh-agent -s)"`
2. 添加SSH私钥：`ssh-add ~/.ssh/id_rsa`

### 问题3：权限问题（Linux/Mac）

**错误信息**：`Permissions 0777 for '/home/user/.ssh/id_rsa' are too open.`

**解决方案**：
```bash
# 修复SSH私钥权限
chmod 600 ~/.ssh/id_rsa

# 修复.ssh目录权限
chmod 700 ~/.ssh
```

### 问题4：多个SSH密钥

如果您有多个SSH密钥，可能需要创建或编辑SSH配置文件：

```bash
# 创建或编辑SSH配置文件
nano ~/.ssh/config
```

添加以下内容：

```
# GitHub
Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_rsa
```

保存文件并退出。

### 问题5：Windows特定问题

#### 问题5.1：SSH命令未找到

**错误信息**：`'ssh' is not recognized as an internal or external command...`

**解决方案**：
1. 确保Git已正确安装
2. 将Git的bin目录添加到系统PATH环境变量
   - 通常位于 `C:\Program Files\Git\bin`
   - 或 `C:\Program Files (x86)\Git\bin`

#### 问题5.2：SSH代理未启动

**解决方案**：
1. 打开PowerShell作为管理员
2. 运行：
   ```powershell
   Set-Service ssh-agent -StartupType Automatic
   Start-Service ssh-agent
   ```
3. 添加SSH私钥：
   ```powershell
   ssh-add $env:USERPROFILE\.ssh\id_rsa
   ```

## 验证SSH配置

完成上述步骤后，您可以通过以下方式验证SSH配置是否正确：

### 1. 测试SSH连接

```bash
ssh -T git@github.com
```

### 2. 测试Git操作

```bash
# 克隆一个测试仓库
git clone git@github.com:v2ray888/vpn-management-system.git test-repo

# 进入测试目录
cd test-repo

# 创建一个测试文件
echo "test" > test.txt

# 添加并提交
git add test.txt
git commit -m "Test SSH connection"

# 推送到GitHub
git push origin main

# 清理测试
cd ..
rm -rf test-repo
```

如果所有步骤都成功完成，说明您的SSH配置已正确设置。

---

现在您可以使用配置好的SSH密钥，运行Git推送脚本将VPN管理系统推送到GitHub仓库。