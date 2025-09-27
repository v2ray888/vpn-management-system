// 国际化工具

// 语言类型
export type Language = 'zh' | 'en' | 'ja' | 'ko'

// 默认语言
export const DEFAULT_LANGUAGE: Language = 'zh'

// 支持的语言列表
export const SUPPORTED_LANGUAGES: Language[] = ['zh', 'en', 'ja', 'ko']

// 语言映射
export const LANGUAGE_MAP: Record<Language, string> = {
  zh: '简体中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어'
}

// 翻译文本接口
export interface TranslationText {
  [key: string]: string | TranslationText
}

// 翻译字典
const translations: Record<Language, TranslationText> = {
  zh: {
    // 通用
    common: {
      success: '操作成功',
      error: '操作失败',
      notFound: '资源不存在',
      unauthorized: '未授权',
      forbidden: '禁止访问',
      serverError: '服务器内部错误',
      networkError: '网络错误',
      loading: '加载中...',
      confirm: '确认',
      cancel: '取消',
      submit: '提交',
      save: '保存',
      delete: '删除',
      edit: '编辑',
      back: '返回',
      refresh: '刷新',
      search: '搜索',
      close: '关闭',
      open: '打开',
      yes: '是',
      no: '否'
    },
    
    // 用户
    user: {
      login: '登录',
      register: '注册',
      logout: '退出登录',
      profile: '个人资料',
      settings: '设置',
      changePassword: '修改密码',
      forgotPassword: '忘记密码',
      resetPassword: '重置密码',
      email: '邮箱',
      username: '用户名',
      password: '密码',
      confirmPassword: '确认密码',
      phone: '手机号',
      avatar: '头像',
      status: '状态',
      active: '激活',
      inactive: '未激活',
      balance: '余额',
      commissionBalance: '佣金余额',
      referralCode: '推荐码',
      createdAt: '注册时间',
      updatedAt: '更新时间'
    },
    
    // 认证
    auth: {
      invalidCredentials: '用户名或密码错误',
      emailAlreadyExists: '邮箱已被注册',
      usernameAlreadyExists: '用户名已被注册',
      passwordTooShort: '密码长度不能少于8位',
      passwordMismatch: '两次输入的密码不一致',
      invalidEmail: '邮箱格式不正确',
      tokenExpired: '令牌已过期',
      tokenInvalid: '令牌无效',
      accountDisabled: '账户已被禁用',
      accountLocked: '账户已被锁定',
      loginSuccess: '登录成功',
      registerSuccess: '注册成功',
      logoutSuccess: '退出登录成功',
      passwordChangeSuccess: '密码修改成功',
      passwordResetSuccess: '密码重置成功'
    },
    
    // 套餐
    plan: {
      plans: '套餐',
      planDetails: '套餐详情',
      planName: '套餐名称',
      planDescription: '套餐描述',
      price: '价格',
      duration: '有效期',
      traffic: '流量',
      deviceLimit: '设备限制',
      buyNow: '立即购买',
      purchaseSuccess: '购买成功',
      purchaseFailed: '购买失败',
      noPlans: '暂无套餐',
      expired: '已过期',
      active: '有效'
    },
    
    // 订单
    order: {
      orders: '订单',
      orderDetails: '订单详情',
      orderNo: '订单号',
      orderStatus: '订单状态',
      orderAmount: '订单金额',
      paymentMethod: '支付方式',
      createTime: '创建时间',
      payTime: '支付时间',
      cancelOrder: '取消订单',
      orderCancelSuccess: '订单取消成功',
      orderCancelFailed: '订单取消失败',
      pending: '待支付',
      paid: '已支付',
      cancelled: '已取消',
      refunded: '已退款'
    },
    
    // 支付
    payment: {
      payment: '支付',
      paymentMethods: '支付方式',
      alipay: '支付宝',
      wechat: '微信支付',
      paypal: 'PayPal',
      balance: '余额支付',
      paymentSuccess: '支付成功',
      paymentFailed: '支付失败',
      paymentProcessing: '支付处理中',
      paymentPending: '待支付',
      insufficientBalance: '余额不足',
      pleaseSelectPaymentMethod: '请选择支付方式'
    },
    
    // 错误
    error: {
      default: '发生未知错误',
      networkError: '网络连接错误，请检查网络设置',
      serverError: '服务器内部错误，请稍后再试',
      unauthorized: '未授权访问，请先登录',
      forbidden: '权限不足，无法访问此资源',
      notFound: '请求的资源不存在',
      validationError: '数据验证失败',
      tooManyRequests: '请求过于频繁，请稍后再试',
      serviceUnavailable: '服务暂时不可用，请稍后再试'
    }
  },
  
  en: {
    // 通用
    common: {
      success: 'Success',
      error: 'Error',
      notFound: 'Not Found',
      unauthorized: 'Unauthorized',
      forbidden: 'Forbidden',
      serverError: 'Server Error',
      networkError: 'Network Error',
      loading: 'Loading...',
      confirm: 'Confirm',
      cancel: 'Cancel',
      submit: 'Submit',
      save: 'Save',
      delete: 'Delete',
      edit: 'Edit',
      back: 'Back',
      refresh: 'Refresh',
      search: 'Search',
      close: 'Close',
      open: 'Open',
      yes: 'Yes',
      no: 'No'
    },
    
    // 用户
    user: {
      login: 'Login',
      register: 'Register',
      logout: 'Logout',
      profile: 'Profile',
      settings: 'Settings',
      changePassword: 'Change Password',
      forgotPassword: 'Forgot Password',
      resetPassword: 'Reset Password',
      email: 'Email',
      username: 'Username',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      phone: 'Phone',
      avatar: 'Avatar',
      status: 'Status',
      active: 'Active',
      inactive: 'Inactive',
      balance: 'Balance',
      commissionBalance: 'Commission Balance',
      referralCode: 'Referral Code',
      createdAt: 'Created At',
      updatedAt: 'Updated At'
    },
    
    // 认证
    auth: {
      invalidCredentials: 'Invalid username or password',
      emailAlreadyExists: 'Email already exists',
      usernameAlreadyExists: 'Username already exists',
      passwordTooShort: 'Password must be at least 8 characters',
      passwordMismatch: 'Passwords do not match',
      invalidEmail: 'Invalid email format',
      tokenExpired: 'Token has expired',
      tokenInvalid: 'Invalid token',
      accountDisabled: 'Account has been disabled',
      accountLocked: 'Account has been locked',
      loginSuccess: 'Login successful',
      registerSuccess: 'Registration successful',
      logoutSuccess: 'Logout successful',
      passwordChangeSuccess: 'Password changed successfully',
      passwordResetSuccess: 'Password reset successful'
    },
    
    // 套餐
    plan: {
      plans: 'Plans',
      planDetails: 'Plan Details',
      planName: 'Plan Name',
      planDescription: 'Plan Description',
      price: 'Price',
      duration: 'Duration',
      traffic: 'Traffic',
      deviceLimit: 'Device Limit',
      buyNow: 'Buy Now',
      purchaseSuccess: 'Purchase successful',
      purchaseFailed: 'Purchase failed',
      noPlans: 'No plans available',
      expired: 'Expired',
      active: 'Active'
    },
    
    // 订单
    order: {
      orders: 'Orders',
      orderDetails: 'Order Details',
      orderNo: 'Order No',
      orderStatus: 'Order Status',
      orderAmount: 'Order Amount',
      paymentMethod: 'Payment Method',
      createTime: 'Create Time',
      payTime: 'Pay Time',
      cancelOrder: 'Cancel Order',
      orderCancelSuccess: 'Order cancelled successfully',
      orderCancelFailed: 'Failed to cancel order',
      pending: 'Pending',
      paid: 'Paid',
      cancelled: 'Cancelled',
      refunded: 'Refunded'
    },
    
    // 支付
    payment: {
      payment: 'Payment',
      paymentMethods: 'Payment Methods',
      alipay: 'Alipay',
      wechat: 'WeChat Pay',
      paypal: 'PayPal',
      balance: 'Balance Payment',
      paymentSuccess: 'Payment successful',
      paymentFailed: 'Payment failed',
      paymentProcessing: 'Payment processing',
      paymentPending: 'Payment pending',
      insufficientBalance: 'Insufficient balance',
      pleaseSelectPaymentMethod: 'Please select a payment method'
    },
    
    // 错误
    error: {
      default: 'An unknown error occurred',
      networkError: 'Network connection error, please check your network settings',
      serverError: 'Server internal error, please try again later',
      unauthorized: 'Unauthorized access, please login first',
      forbidden: 'Insufficient permissions to access this resource',
      notFound: 'The requested resource does not exist',
      validationError: 'Data validation failed',
      tooManyRequests: 'Too many requests, please try again later',
      serviceUnavailable: 'Service temporarily unavailable, please try again later'
    }
  },
  
  // 日语翻译
  ja: {
    // 这里可以添加日语翻译
    common: {
      success: '成功',
      error: 'エラー',
      // 其他翻译...
    }
    // 其他模块的翻译...
  },
  
  // 韩语翻译
  ko: {
    // 这里可以添加韩语翻译
    common: {
      success: '성공',
      error: '오류',
      // 其他翻译...
    }
    // 其他模块的翻译...
  }
}

// 获取翻译文本
export function t(key: string, language: Language = DEFAULT_LANGUAGE): string {
  const keys = key.split('.')
  let value: any = translations[language]
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k]
    } else {
      // 如果当前语言没有找到翻译，尝试使用默认语言
      if (language !== DEFAULT_LANGUAGE) {
        return t(key, DEFAULT_LANGUAGE)
      }
      return key // 如果都没有找到，返回key
    }
  }
  
  return typeof value === 'string' ? value : key
}

// 检测语言
export function detectLanguage(acceptLanguage: string): Language {
  if (!acceptLanguage) {
    return DEFAULT_LANGUAGE
  }
  
  const languages = acceptLanguage.split(',').map(lang => {
    const [language] = lang.split(';')
    return language.trim().toLowerCase()
  })
  
  for (const lang of languages) {
    // 检查是否完全匹配支持的语言
    if (SUPPORTED_LANGUAGES.includes(lang as Language)) {
      return lang as Language
    }
    
    // 检查是否匹配语言代码的前缀
    for (const supportedLang of SUPPORTED_LANGUAGES) {
      if (lang.startsWith(supportedLang)) {
        return supportedLang
      }
    }
  }
  
  return DEFAULT_LANGUAGE
}

// 格式化翻译文本（支持变量替换）
export function formatT(key: string, variables: Record<string, string | number>, language: Language = DEFAULT_LANGUAGE): string {
  let text = t(key, language)
  
  for (const [varName, value] of Object.entries(variables)) {
    text = text.replace(new RegExp(`\\{\\{${varName}\\}\\}`, 'g'), String(value))
  }
  
  return text
}

// 获取所有支持的语言
export function getSupportedLanguages(): Array<{ code: Language; name: string }> {
  return SUPPORTED_LANGUAGES.map(code => ({
    code,
    name: LANGUAGE_MAP[code]
  }))
}

// 检查语言是否受支持
export function isLanguageSupported(language: string): language is Language {
  return SUPPORTED_LANGUAGES.includes(language as Language)
}

// 国际化中间件
export function i18nMiddleware() {
  return async (c: any, next: any) => {
    // 从请求头获取语言偏好
    const acceptLanguage = c.req.header('Accept-Language') || ''
    
    // 检测语言
    const language = detectLanguage(acceptLanguage)
    
    // 将语言信息添加到上下文中
    c.set('language', language)
    
    await next()
  }
}