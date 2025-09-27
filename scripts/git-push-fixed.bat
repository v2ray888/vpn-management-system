@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo =========================================
echo VPN管理系统Git推送脚本（修复版）
echo =========================================
echo 目标仓库: git@github.com:v2ray888/vpn-management-system.git
echo =========================================

REM 检查Git是否安装
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: Git 未安装，请先安装 Git
    pause
    exit /b 1
)

REM 检查是否已配置Git用户信息
for /f "tokens=*" %%a in ('git config --global user.name') do set git_username=%%a
if "!git_username!"=="" (
    echo 请先配置Git用户名:
    set /p username=请输入您的姓名: 
    git config --global user.name "!username!"
)

for /f "tokens=*" %%a in ('git config --global user.email') do set git_email=%%a
if "!git_email!"=="" (
    echo 请先配置Git邮箱:
    set /p email=请输入您的邮箱: 
    git config --global user.email "!email!"
)

REM 检查SSH密钥是否存在
if not exist "%USERPROFILE%\.ssh\id_rsa.pub" (
    echo SSH密钥不存在，正在生成...
    ssh-keygen -t rsa -b 4096 -C "!email!" -f "%USERPROFILE%\.ssh\id_rsa" -N ""
    
    echo.
    echo SSH密钥已生成，请将以下公钥添加到GitHub:
    echo ----------------------------------------
    type "%USERPROFILE%\.ssh\id_rsa.pub"
    echo ----------------------------------------
    echo.
    echo 添加步骤:
    echo 1. 登录GitHub
    echo 2. 点击右上角的头像，选择 'Settings'
    echo 3. 在左侧菜单中点击 'SSH and GPG keys'
    echo 4. 点击 'New SSH key'
    echo 5. 输入标题（例如：'My Laptop'）
    echo 6. 将上述公钥复制并粘贴到 'Key' 文本框中
    echo 7. 点击 'Add SSH key'
    echo.
    echo 请完成上述步骤后，按任意键继续...
    pause >nul
)

REM 启动SSH代理并添加密钥
echo 启动SSH代理...
start-ssh-agent.cmd >nul 2>&1

echo 添加SSH私钥到代理...
ssh-add "%USERPROFILE%\.ssh\id_rsa" >nul 2>&1
if %errorlevel% neq 0 (
    echo 警告: 无法添加SSH私钥到代理，可能需要手动操作
    echo 请尝试手动运行: ssh-add "%USERPROFILE%\.ssh\id_rsa"
)

REM 测试SSH连接
echo 测试SSH连接到GitHub...
ssh -T git@github.com >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo SSH连接失败，请检查以下内容:
    echo 1. SSH公钥是否已正确添加到GitHub
    echo 2. SSH私钥是否存在于 %USERPROFILE%\.ssh\id_rsa
    echo 3. 防火墙是否阻止了SSH连接
    echo.
    echo 您可以手动测试SSH连接:
    echo ssh -T git@github.com
    echo.
    echo 如果问题仍然存在，请参考 SSH_SETUP_GUIDE.md 文档
    echo.
    pause
    exit /b 1
)
echo SSH连接成功！

REM 检查是否已初始化Git仓库
if not exist ".git" (
    echo 初始化Git仓库...
    git init
    
    echo 添加所有文件到暂存区...
    git add .
    
    echo 提交初始更改...
    git commit -m "Initial commit: VPN management system"
)

REM 检查是否已添加远程仓库
git remote get-url origin >nul 2>&1
if %errorlevel% neq 0 (
    echo 添加远程仓库...
    git remote add origin git@github.com:v2ray888/vpn-management-system.git
)

REM 检查当前状态
echo 检查当前状态...
git status

REM 询问是否要添加所有更改
set /p add_all=是否要添加所有更改到暂存区? (y/n): 
if /i "!add_all!"=="y" (
    echo 添加所有文件到暂存区...
    git add .
)

REM 询问提交信息
set /p commit_message=请输入提交信息: 
if "!commit_message!"=="" (
    set commit_message=Update VPN management system
)

echo 提交更改...
git commit -m "!commit_message!"

REM 检查当前分支
for /f "tokens=*" %%a in ('git rev-parse --abbrev-ref HEAD') do set current_branch=%%a
echo 当前分支: !current_branch!

REM 如果当前分支不是main，询问是否要切换到main
if not "!current_branch!"=="main" (
    set /p switch_branch=当前分支不是main，是否要切换到main分支? (y/n): 
    if /i "!switch_branch!"=="y" (
        echo 切换到main分支...
        git checkout -b main
    )
)

REM 询问是否要拉取远程更改
set /p pull_changes=是否要拉取远程仓库的最新更改? (y/n): 
if /i "!pull_changes!"=="y" (
    echo 拉取远程仓库的最新更改...
    git pull origin main --allow-unrelated-histories
)

REM 推送到GitHub
echo 推送到GitHub...
git push -u origin main

if %errorlevel% equ 0 (
    echo =========================================
    echo 推送成功！
    echo =========================================
    echo 仓库地址: https://github.com/v2ray888/vpn-management-system
    echo =========================================
) else (
    echo =========================================
    echo 推送失败，请检查错误信息
    echo =========================================
    pause
    exit /b 1
)

pause