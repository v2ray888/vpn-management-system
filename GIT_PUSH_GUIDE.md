# VPN管理系统Git推送指南

本指南将帮助您将VPN管理系统推送到GitHub仓库：`git@github.com:v2ray888/vpn-management-system.git`

## 前提条件

在开始之前，请确保您已准备好以下内容：

1. **Git安装** - 确保您的系统已安装Git
2. **GitHub账户** - 确保您有GitHub账户
3. **SSH密钥配置** - 确保您的SSH密钥已添加到GitHub账户

## 步骤1：检查Git安装

```bash
# 检查Git版本
git --version
```

如果未安装Git，请根据您的操作系统安装Git。

## 步骤2：配置Git用户信息

```bash
# 配置用户名
git config --global user.name "Your Name"

# 配置邮箱
git config --global user.email "your.email@example.com"
```

请将 "Your Name" 和 "your.email@example.com" 替换为您的实际信息。

## 步骤3：检查SSH密钥

```bash
# 检查是否已有SSH密钥
ls -al ~/.ssh
```

如果看到 `id_rsa` 和 `id_rsa.pub` 文件，说明您已有SSH密钥。如果没有，请继续步骤4。

## 步骤4：生成SSH密钥（如果需要）

```bash
# 生成SSH密钥
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"
```

请将 "your.email@example.com" 替换为您的实际邮箱。按Enter键接受默认文件位置，并可以选择设置密码。

## 步骤5：启动SSH代理并添加密钥

```bash
# 启动SSH代理
eval "$(ssh-agent -s)"

# 添加SSH私钥到代理
ssh-add ~/.ssh/id_rsa
```

## 步骤6：将SSH公钥添加到GitHub

```bash
# 显示SSH公钥
cat ~/.ssh/id_rsa.pub
```

复制显示的公钥（从 `ssh-rsa` 开始到 `your.email@example.com` 结束），然后：

1. 登录GitHub
2. 点击右上角的头像，选择 "Settings"
3. 在左侧菜单中点击 "SSH and GPG keys"
4. 点击 "New SSH key"
5. 输入标题（例如："My Laptop"）
6. 将复制的公钥粘贴到 "Key" 文本框中
7. 点击 "Add SSH key"

## 步骤7：测试SSH连接

```bash
# 测试SSH连接到GitHub
ssh -T git@github.com
```

如果看到类似以下的消息，说明连接成功：

```
Hi v2ray888! You've successfully authenticated, but GitHub does not provide shell access.
```

## 步骤8：初始化Git仓库（如果尚未初始化）

如果您当前在一个全新的项目目录中，需要初始化Git仓库：

```bash
# 初始化Git仓库
git init

# 添加所有文件到暂存区
git add .

# 提交初始更改
git commit -m "Initial commit: VPN management system"
```

## 步骤9：添加远程仓库

```bash
# 添加远程仓库
git remote add origin git@github.com:v2ray888/vpn-management-system.git
```

## 步骤10：推送代码到GitHub

### 首次推送（如果仓库已存在）

```bash
# 拉取远程仓库的最新更改（如果有）
git pull origin main --allow-unrelated-histories

# 推送代码到GitHub
git push -u origin main
```

### 如果远程仓库不存在（首次创建）

```bash
# 推送代码到GitHub并创建main分支
git push -u origin main
```

## 步骤11：验证推送

登录GitHub，访问 `https://github.com/v2ray888/vpn-management-system`，确保您的代码已成功推送。

## 常见问题解决

### 问题1：权限被拒绝

**错误信息**：`Permission denied (publickey).`

**解决方案**：
1. 确保SSH公钥已正确添加到GitHub
2. 确保SSH私钥已添加到SSH代理
3. 检查SSH连接：`ssh -T git@github.com`

### 问题2：仓库不存在

**错误信息**：`ERROR: Repository not found.`

**解决方案**：
1. 确保GitHub用户名和仓库名称正确
2. 确保您有访问该仓库的权限
3. 如果仓库不存在，需要在GitHub上先创建

### 问题3：分支名称问题

**错误信息**：`src refspec main does not match any`

**解决方案**：
1. 检查当前分支名称：`git branch`
2. 如果是master分支，使用：`git push -u origin master`
3. 或者重命名分支为main：`git branch -m main`

### 问题4：历史记录冲突

**错误信息**：`fatal: refusing to merge unrelated histories`

**解决方案**：
1. 使用 `--allow-unrelated-histories` 选项：`git pull origin main --allow-unrelated-histories`
2. 解决可能的合并冲突
3. 提交合并结果
4. 再次推送：`git push origin main`

## 后续维护

### 日常开发流程

```bash
# 检查当前状态
git status

# 添加修改的文件
git add .

# 提交更改
git commit -m "描述您的更改"

# 推送到GitHub
git push origin main
```

### 创建新分支

```bash
# 创建并切换到新分支
git checkout -b feature/your-feature-name

# 在新分支上工作...

# 提交更改
git add .
git commit -m "Add new feature"

# 推送新分支到GitHub
git push -u origin feature/your-feature-name
```

### 合并分支

```bash
# 切换到main分支
git checkout main

# 拉取最新更改
git pull origin main

# 合并功能分支
git merge feature/your-feature-name

# 推送到GitHub
git push origin main
```

---

恭喜！您已成功将VPN管理系统推送到GitHub仓库。现在您可以与团队成员协作开发，或使用GitHub Actions进行CI/CD自动化部署。