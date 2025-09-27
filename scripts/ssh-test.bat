@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo =========================================
echo VPN管理系统SSH测试脚本
echo =========================================

REM 检查Git是否安装
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: Git 未安装，请先安装 Git
    echo 下载地址: https://git-scm.com/download/win
    pause
    exit /b 1
)

echo Git 已安装: 
git --version
echo.

REM 检查是否已配置Git用户信息
for /f "tokens=*" %%a in ('git config --global user.name') do set git_username=%%a
if "!git_username!"=="" (
    echo 警告: Git用户名未配置
    set /p username=请输入您的姓名: 
    git config --global user.name "!username!"
) else (
    echo Git用户名已配置: !git_username!
)

for /f "tokens=*" %%a in ('git config --global user.email') do set git_email=%%a
if "!git_email!"=="" (
    echo 警告: Git邮箱未配置
    set /p email=请输入您的邮箱: 
    git config --global user.email "!email!"
) else (
    echo Git邮箱已配置: !git_email!
)
echo.

REM 检查SSH密钥是否存在
if exist "%USERPROFILE%\.ssh\id_rsa.pub" (
    echo SSH公钥已存在: %USERPROFILE%\.ssh\id_rsa.pub
    echo.
    echo 您的SSH公钥内容:
    echo ----------------------------------------
    type "%USERPROFILE%\.ssh\id_rsa.pub"
    echo ----------------------------------------
    echo.
    
    REM 询问是否要重新生成SSH密钥
    set /p regen_key=是否要重新生成SSH密钥? (y/n): 
    if /i "!regen_key!"=="y" (
        echo 正在重新生成SSH密钥...
        ssh-keygen -t rsa -b 4096 -C "!git_email!" -f "%USERPROFILE%\.ssh\id_rsa" -N ""
        echo.
        echo 新的SSH公钥内容:
        echo ----------------------------------------
        type "%USERPROFILE%\.ssh\id_rsa.pub"
        echo ----------------------------------------
        echo.
    )
) else (
    echo SSH密钥不存在，正在生成...
    ssh-keygen -t rsa -b 4096 -C "!git_email!" -f "%USERPROFILE%\.ssh\id_rsa" -N ""
    echo.
    echo SSH公钥已生成，内容如下:
    echo ----------------------------------------
    type "%USERPROFILE%\.ssh\id_rsa.pub"
    echo ----------------------------------------
    echo.
)

REM 显示GitHub添加SSH密钥的步骤
echo 请按照以下步骤将SSH公钥添加到GitHub:
echo 1. 登录GitHub: https://github.com
echo 2. 点击右上角的头像，选择 'Settings'
echo 3. 在左侧菜单中点击 'SSH and GPG keys'
echo 4. 点击 'New SSH key'
echo 5. 输入标题（例如：'My Laptop'）
echo 6. 将上述公钥全部复制并粘贴到 'Key' 文本框中
echo 7. 点击 'Add SSH key'
echo.

REM 询问是否已添加SSH密钥到GitHub
set /p key_added=是否已将SSH公钥添加到GitHub? (y/n): 
if /i "!key_added!"=="y" (
    echo 启动SSH代理...
    start-ssh-agent.cmd >nul 2>&1
    
    echo 添加SSH私钥到代理...
    ssh-add "%USERPROFILE%\.ssh\id_rsa" >nul 2>&1
    if %errorlevel% neq 0 (
        echo 警告: 无法添加SSH私钥到代理
    )
    
    echo 测试SSH连接到GitHub...
    ssh -T git@github.com
    if %errorlevel% equ 0 (
        echo.
        echo =========================================
        echo SSH连接测试成功！
        echo =========================================
        echo 现在您可以运行Git推送脚本了:
        echo scripts\git-push-fixed.bat
        echo =========================================
    ) else (
        echo.
        echo =========================================
        echo SSH连接测试失败！
        echo =========================================
        echo 可能的原因:
        echo 1. SSH公钥未正确添加到GitHub
        echo 2. 防火墙阻止了SSH连接
        echo 3. SSH代理未正确运行
        echo.
        echo 请检查上述内容后重试
        echo =========================================
    )
) else (
    echo.
    echo 请先将SSH公钥添加到GitHub，然后重新运行此脚本
    echo.
)

pause