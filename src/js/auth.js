// 认证管理类
class AuthManager {
    constructor() {
        this.cognitoUser = null;
        this.session = null;
        this.userPool = null;
        this.init();
    }

    init() {
        // 检查是否为演示模式
        this.isDemoMode = this.isInDemoMode();
        
        if (this.isDemoMode) {
            console.log('🎭 运行在演示模式');
            this.showAuthModal();
            return;
        }
        
        // 初始化Cognito User Pool
        const poolData = {
            UserPoolId: AWS_CONFIG.cognito.userPoolId,
            ClientId: AWS_CONFIG.cognito.clientId
        };
        
        this.userPool = new AmazonCognitoIdentity.CognitoUserPool(poolData);
        
        // 检查当前用户会话
        this.checkCurrentUser();
    }

    // 检查是否为演示模式
    isInDemoMode() {
        return AWS_CONFIG.cognito.userPoolId.includes('XXXXXXXXX') || 
               typeof window.demoMode !== 'undefined';
    }

    // 检查当前用户
    checkCurrentUser() {
        const cognitoUser = this.userPool.getCurrentUser();
        
        if (cognitoUser) {
            cognitoUser.getSession((err, session) => {
                if (err) {
                    console.error('Session error:', err);
                    this.showAuthModal();
                    return;
                }
                
                if (session.isValid()) {
                    this.cognitoUser = cognitoUser;
                    this.session = session;
                    this.onAuthSuccess();
                } else {
                    this.showAuthModal();
                }
            });
        } else {
            this.showAuthModal();
        }
    }

    // 显示认证模态框
    showAuthModal() {
        document.getElementById('authModal').style.display = 'block';
        document.querySelector('.main-content').style.display = 'none';
    }

    // 隐藏认证模态框
    hideAuthModal() {
        document.getElementById('authModal').style.display = 'none';
        document.querySelector('.main-content').style.display = 'block';
    }

    // 用户注册
    async register(email, password, firstName, lastName) {
        if (this.isDemoMode) {
            return window.demoMode.register(email, password, firstName, lastName);
        }
        
        return new Promise((resolve, reject) => {
            const attributeList = [
                new AmazonCognitoIdentity.CognitoUserAttribute({
                    Name: 'email',
                    Value: email
                }),
                new AmazonCognitoIdentity.CognitoUserAttribute({
                    Name: 'given_name',
                    Value: firstName
                }),
                new AmazonCognitoIdentity.CognitoUserAttribute({
                    Name: 'family_name',
                    Value: lastName
                })
            ];

            this.userPool.signUp(email, password, attributeList, null, (err, result) => {
                if (err) {
                    reject(this.parseAuthError(err));
                    return;
                }
                
                this.cognitoUser = result.user;
                resolve(result);
            });
        });
    }

    // 用户登录
    async login(email, password) {
        if (this.isDemoMode) {
            const session = await window.demoMode.login(email, password);
            this.cognitoUser = window.demoMode.getCurrentUser();
            this.session = session;
            return session;
        }
        return new Promise((resolve, reject) => {
            const authenticationData = {
                Username: email,
                Password: password
            };
            
            const authenticationDetails = new AmazonCognitoIdentity.AuthenticationDetails(authenticationData);
            
            const userData = {
                Username: email,
                Pool: this.userPool
            };
            
            const cognitoUser = new AmazonCognitoIdentity.CognitoUser(userData);
            
            cognitoUser.authenticateUser(authenticationDetails, {
                onSuccess: (session) => {
                    this.cognitoUser = cognitoUser;
                    this.session = session;
                    resolve(session);
                },
                onFailure: (err) => {
                    reject(this.parseAuthError(err));
                },
                newPasswordRequired: (userAttributes, requiredAttributes) => {
                    // 处理首次登录需要更改密码的情况
                    reject(new Error('New password required. Please contact administrator.'));
                }
            });
        });
    }

    // 用户登出
    logout() {
        if (this.cognitoUser) {
            this.cognitoUser.signOut();
            this.cognitoUser = null;
            this.session = null;
        }
        
        this.showAuthModal();
        this.showMessage('success', SUCCESS_MESSAGES.auth.logoutSuccess);
    }

    // 获取用户信息
    getCurrentUser() {
        return this.cognitoUser;
    }

    // 获取JWT Token
    getJWTToken() {
        if (this.isDemoMode) {
            return window.demoMode.getJWTToken();
        }
        
        if (this.session) {
            return this.session.getIdToken().getJwtToken();
        }
        return null;
    }

    // 获取用户属性
    async getUserAttributes() {
        return new Promise((resolve, reject) => {
            if (!this.cognitoUser) {
                reject(new Error('No authenticated user'));
                return;
            }

            this.cognitoUser.getUserAttributes((err, attributes) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const userInfo = {};
                attributes.forEach(attr => {
                    userInfo[attr.getName()] = attr.getValue();
                });
                
                resolve(userInfo);
            });
        });
    }

    // 认证成功处理
    onAuthSuccess() {
        this.hideAuthModal();
        this.showMessage('success', SUCCESS_MESSAGES.auth.loginSuccess);
        
        // 初始化应用
        if (window.app) {
            window.app.init();
        }
    }

    // 解析认证错误
    parseAuthError(error) {
        const errorCode = error.code || error.name;
        
        switch (errorCode) {
            case 'NotAuthorizedException':
                return new Error(ERROR_MESSAGES.auth.invalidCredentials);
            case 'UserNotFoundException':
                return new Error(ERROR_MESSAGES.auth.userNotFound);
            case 'UserNotConfirmedException':
                return new Error(ERROR_MESSAGES.auth.userNotConfirmed);
            case 'InvalidPasswordException':
                return new Error(ERROR_MESSAGES.auth.passwordTooWeak);
            case 'UsernameExistsException':
                return new Error(ERROR_MESSAGES.auth.emailExists);
            case 'NetworkError':
                return new Error(ERROR_MESSAGES.auth.networkError);
            default:
                return new Error(ERROR_MESSAGES.auth.unknownError);
        }
    }

    // 显示消息
    showMessage(type, message) {
        // 创建消息元素
        const messageDiv = document.createElement('div');
        messageDiv.className = `${type}-message`;
        messageDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
        `;

        // 添加到页面
        document.body.appendChild(messageDiv);

        // 3秒后自动移除
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 3000);
    }

    // 验证密码强度
    validatePassword(password) {
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /\d/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        };

        const score = Object.values(requirements).filter(Boolean).length;
        let strength = 'weak';
        
        if (score >= 4) strength = 'strong';
        else if (score >= 3) strength = 'medium';

        return { requirements, strength, score };
    }
}

// 初始化认证管理器
const authManager = new AuthManager();

// DOM内容加载完成后初始化事件监听器
document.addEventListener('DOMContentLoaded', () => {
    initAuthEventListeners();
});

function initAuthEventListeners() {
    // 模态框关闭事件
    const modal = document.getElementById('authModal');
    const closeBtn = document.querySelector('.close');
    
    closeBtn.addEventListener('click', () => {
        // 只有在用户已认证的情况下才允许关闭模态框
        if (authManager.session && authManager.session.isValid()) {
            authManager.hideAuthModal();
        }
    });

    // 点击模态框外部关闭（仅当已认证时）
    window.addEventListener('click', (event) => {
        if (event.target === modal && authManager.session && authManager.session.isValid()) {
            authManager.hideAuthModal();
        }
    });

    // 标签切换
    const tabButtons = document.querySelectorAll('.tab-button');
    const authTabs = document.querySelectorAll('.auth-tab');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');
            
            // 更新按钮状态
            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // 更新标签内容
            authTabs.forEach(tab => {
                tab.classList.remove('active');
                if (tab.id === targetTab + 'Tab') {
                    tab.classList.add('active');
                }
            });
        });
    });

    // 标签切换链接
    document.querySelectorAll('.auth-switch a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = link.getAttribute('data-tab');
            const targetButton = document.querySelector(`[data-tab="${targetTab}"]`);
            if (targetButton) targetButton.click();
        });
    });

    // 登录表单
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        
        // 显示加载状态
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
        
        try {
            await authManager.login(email, password);
            authManager.onAuthSuccess();
        } catch (error) {
            showAuthError(error.message);
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        }
    });

    // 注册表单
    const registerForm = document.getElementById('registerForm');
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const firstName = document.getElementById('firstName').value;
        const lastName = document.getElementById('lastName').value;
        const submitBtn = registerForm.querySelector('button[type="submit"]');
        
        // 验证密码匹配
        if (password !== confirmPassword) {
            showAuthError('Passwords do not match.');
            return;
        }
        
        // 验证密码强度
        const passwordValidation = authManager.validatePassword(password);
        if (passwordValidation.strength === 'weak') {
            showAuthError(ERROR_MESSAGES.auth.passwordTooWeak);
            return;
        }
        
        // 显示加载状态
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
        
        try {
            await authManager.register(email, password, firstName, lastName);
            showAuthSuccess(SUCCESS_MESSAGES.auth.registerSuccess);
            
            // 切换到登录标签
            setTimeout(() => {
                document.querySelector('[data-tab="login"]').click();
            }, 2000);
        } catch (error) {
            showAuthError(error.message);
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        }
    });

    // 密码强度检查
    const passwordInput = document.getElementById('registerPassword');
    passwordInput.addEventListener('input', (e) => {
        const password = e.target.value;
        const validation = authManager.validatePassword(password);
        updatePasswordStrength(validation);
    });

    // 登出按钮
    document.getElementById('logoutBtn').addEventListener('click', () => {
        authManager.logout();
    });
}

// 显示认证错误
function showAuthError(message) {
    removeAuthMessages();
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'auth-error';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    const activeTab = document.querySelector('.auth-tab.active');
    const form = activeTab.querySelector('form');
    form.insertBefore(errorDiv, form.firstChild);
}

// 显示认证成功消息
function showAuthSuccess(message) {
    removeAuthMessages();
    
    const successDiv = document.createElement('div');
    successDiv.className = 'auth-success';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    const activeTab = document.querySelector('.auth-tab.active');
    const form = activeTab.querySelector('form');
    form.insertBefore(successDiv, form.firstChild);
}

// 移除认证消息
function removeAuthMessages() {
    document.querySelectorAll('.auth-error, .auth-success').forEach(el => {
        el.remove();
    });
}

// 更新密码强度指示器
function updatePasswordStrength(validation) {
    let strengthIndicator = document.querySelector('.password-strength');
    
    if (!strengthIndicator) {
        strengthIndicator = document.createElement('div');
        strengthIndicator.className = 'password-strength';
        strengthIndicator.innerHTML = '<div class="password-strength-bar"></div>';
        
        const passwordInput = document.getElementById('registerPassword');
        passwordInput.parentNode.appendChild(strengthIndicator);
    }
    
    const bar = strengthIndicator.querySelector('.password-strength-bar');
    bar.className = `password-strength-bar ${validation.strength}`;
}

// 导出认证管理器
window.authManager = authManager;
