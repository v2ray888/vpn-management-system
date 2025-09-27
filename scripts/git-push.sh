#!/bin/bash

# VPN管理系统Git推送脚本

echo "========================================="
echo "VPN管理系统Git推送脚本"
echo "========================================="
echo "目标仓库: git@github.com:v2ray888/vpn-management-system.git"
echo "========================================="

# 检查Git是否安装
if ! command -v git &> /dev/null; then
    echo "错误: Git 未安装，请先安装 Git"
    exit 1
fi

# 检查是否已配置Git用户信息
if [ -z "$(git config --global user.name)" ]; then
    echo "请先配置Git用户名:"
    read -p "请输入您的姓名: " username
    git config --global user.name "$username"
fi

if [ -z "$(git config --global user.email)" ]; then
    echo "请先配置Git邮箱:"
    read -p "请输入您的邮箱: " email
    git config --global user.email "$email"
fi

# 检查SSH密钥是否存在
if [ ! -f ~/.ssh/id_rsa.pub ]; then
    echo "SSH密钥不存在，正在生成..."
    ssh-keygen -t rsa -b 4096 -C "$email"
    
    echo "启动SSH代理..."
    eval "$(ssh-agent -s)"
    
    echo "添加SSH私钥到代理..."
    ssh-add ~/.ssh/id_rsa
    
    echo "SSH密钥已生成，请将以下公钥添加到GitHub:"
    echo "----------------------------------------"
    cat ~/.ssh/id_rsa.pub
    echo "----------------------------------------"
    echo "1. 登录GitHub"
    echo "2. 点击右上角的头像，选择 'Settings'"
    echo "3. 在左侧菜单中点击 'SSH and GPG keys'"
    echo "4. 点击 'New SSH key'"
    echo "5. 输入标题（例如：'My Laptop'）"
    echo "6. 将上述公钥粘贴到 'Key' 文本框中"
    echo "7. 点击 'Add SSH key'"
    echo ""
    read -p "完成SSH密钥配置后，按Enter键继续..."
fi

# 测试SSH连接
echo "测试SSH连接到GitHub..."
ssh -T git@github.com
if [ $? -ne 0 ]; then
    echo "SSH连接失败，请检查SSH密钥配置"
    exit 1
fi
echo "SSH连接成功！"

# 检查是否已初始化Git仓库
if [ ! -d .git ]; then
    echo "初始化Git仓库..."
    git init
    
    echo "添加所有文件到暂存区..."
    git add .
    
    echo "提交初始更改..."
    git commit -m "Initial commit: VPN management system"
fi

# 检查是否已添加远程仓库
if ! git remote get-url origin &> /dev/null; then
    echo "添加远程仓库..."
    git remote add origin git@github.com:v2ray888/vpn-management-system.git
fi

# 检查当前状态
echo "检查当前状态..."
git status

# 询问是否要添加所有更改
read -p "是否要添加所有更改到暂存区? (y/n): " add_all
if [ "$add_all" = "y" ] || [ "$add_all" = "Y" ]; then
    echo "添加所有文件到暂存区..."
    git add .
fi

# 询问提交信息
read -p "请输入提交信息: " commit_message
if [ -z "$commit_message" ]; then
    commit_message="Update VPN management system"
fi

echo "提交更改..."
git commit -m "$commit_message"

# 检查当前分支
current_branch=$(git rev-parse --abbrev-ref HEAD)
echo "当前分支: $current_branch"

# 如果当前分支不是main，询问是否要切换到main
if [ "$current_branch" != "main" ]; then
    read -p "当前分支不是main，是否要切换到main分支? (y/n): " switch_branch
    if [ "$switch_branch" = "y" ] || [ "$switch_branch" = "Y" ]; then
        echo "切换到main分支..."
        git checkout -b main
    fi
fi

# 询问是否要拉取远程更改
read -p "是否要拉取远程仓库的最新更改? (y/n): " pull_changes
if [ "$pull_changes" = "y" ] || [ "$pull_changes" = "Y" ]; then
    echo "拉取远程仓库的最新更改..."
    git pull origin main --allow-unrelated-histories
fi

# 推送到GitHub
echo "推送到GitHub..."
git push -u origin main

if [ $? -eq 0 ]; then
    echo "========================================="
    echo "推送成功！"
    echo "========================================="
    echo "仓库地址: https://github.com/v2ray888/vpn-management-system"
    echo "========================================="
else
    echo "========================================="
    echo "推送失败，请检查错误信息"
    echo "========================================="
    exit 1
fi