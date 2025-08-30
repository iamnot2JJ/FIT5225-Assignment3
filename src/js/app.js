// 主应用程序类
class BirdTagApp {
    constructor() {
        this.currentSection = 'welcome';
        this.managers = {};
        this.init();
    }

    init() {
        this.initNavigation();
        this.initManagers();
        this.checkAuthentication();
        this.initDemoMode();
    }

    // 初始化演示模式
    initDemoMode() {
        if (window.demoMode && window.demoMode.isDemoMode) {
            this.showDemoBanner();
        }
    }

    // 显示演示模式横幅
    showDemoBanner() {
        const demoBanner = document.getElementById('demoBanner');
        const mainContent = document.querySelector('.main-content');
        
        demoBanner.style.display = 'block';
        mainContent.classList.add('demo-mode');

        // 关闭按钮事件
        document.getElementById('closeDemoBanner').addEventListener('click', () => {
            demoBanner.style.display = 'none';
            mainContent.classList.remove('demo-mode');
        });
    }

    // 初始化导航
    initNavigation() {
        // 导航按钮事件
        document.getElementById('uploadBtn').addEventListener('click', () => {
            this.showSection('upload');
        });

        document.getElementById('searchBtn').addEventListener('click', () => {
            this.showSection('search');
        });

        document.getElementById('manageBtn').addEventListener('click', () => {
            this.showSection('manage');
        });

        // 移动端菜单切换
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });

        // 点击菜单项后关闭移动端菜单
        document.querySelectorAll('.nav-button').forEach(button => {
            button.addEventListener('click', () => {
                navMenu.classList.remove('active');
            });
        });
    }

    // 显示指定区域
    showSection(sectionName) {
        // 隐藏所有区域
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // 显示指定区域
        const targetSection = document.getElementById(sectionName + 'Section');
        if (targetSection) {
            targetSection.classList.add('active');
            this.currentSection = sectionName;
        }

        // 更新导航状态
        this.updateNavigation(sectionName);

        // 如果是首次显示某个区域，初始化相关功能
        this.initSectionFeatures(sectionName);
    }

    // 更新导航状态
    updateNavigation(activeSection) {
        document.querySelectorAll('.nav-button').forEach(button => {
            button.classList.remove('active');
        });

        const activeButton = document.getElementById(activeSection + 'Btn');
        if (activeButton) {
            activeButton.classList.add('active');
        }
    }

    // 初始化区域特定功能
    initSectionFeatures(sectionName) {
        switch (sectionName) {
            case 'upload':
                if (!this.managers.upload) {
                    this.managers.upload = new UploadManager();
                }
                break;
            case 'search':
                if (!this.managers.search) {
                    this.managers.search = new SearchManager();
                }
                break;
            case 'manage':
                if (!this.managers.manage) {
                    this.managers.manage = new ManageManager();
                }
                break;
        }
    }

    // 初始化管理器
    initManagers() {
        // 延迟初始化，等待用户认证完成
        this.managersInitialized = false;
    }

    // 初始化所有功能管理器（认证后调用）
    initAllManagers() {
        if (this.managersInitialized) return;

        try {
            // 初始化功能管理器
            this.managers.search = new SearchManager();
            this.managers.manage = new ManageManager();
            
            // 上传管理器需要认证信息，所以在这里初始化
            if (authManager.session && authManager.session.isValid()) {
                this.managers.upload = new UploadManager();
            }

            this.managersInitialized = true;
            console.log('All managers initialized successfully');
        } catch (error) {
            console.error('Error initializing managers:', error);
        }
    }

    // 检查认证状态
    checkAuthentication() {
        // 定期检查认证状态
        const authCheck = setInterval(() => {
            if (authManager.session && authManager.session.isValid()) {
                this.onAuthenticationSuccess();
                clearInterval(authCheck);
            }
        }, 500);

        // 10秒后停止检查，避免无限循环
        setTimeout(() => {
            clearInterval(authCheck);
        }, 10000);
    }

    // 认证成功处理
    onAuthenticationSuccess() {
        console.log('User authenticated successfully');
        
        // 初始化所有管理器
        this.initAllManagers();
        
        // 显示欢迎区域
        this.showSection('welcome');
        
        // 加载用户信息
        this.loadUserInfo();
        
        // 设置AWS配置
        this.configureAWS();
    }

    // 加载用户信息
    async loadUserInfo() {
        try {
            const userAttributes = await authManager.getUserAttributes();
            this.displayUserInfo(userAttributes);
        } catch (error) {
            console.error('Failed to load user info:', error);
        }
    }

    // 显示用户信息
    displayUserInfo(userInfo) {
        // 更新欢迎消息
        const welcomeSection = document.getElementById('welcomeSection');
        const existingWelcome = welcomeSection.querySelector('.user-welcome');
        
        if (existingWelcome) {
            existingWelcome.remove();
        }

        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'user-welcome';
        welcomeDiv.innerHTML = `
            <div class="user-info">
                <h2>Welcome back, ${userInfo.given_name || 'User'}!</h2>
                <p>Ready to explore and organize your bird media collection?</p>
            </div>
        `;

        const hero = welcomeSection.querySelector('.hero');
        hero.insertBefore(welcomeDiv, hero.firstChild);
    }

    // 配置AWS
    configureAWS() {
        if (!authManager.session) return;

        try {
            // 配置AWS凭证
            AWS.config.update({
                region: AWS_CONFIG.region,
                credentials: new AWS.CognitoIdentityCredentials({
                    IdentityPoolId: AWS_CONFIG.cognito.identityPoolId,
                    Logins: {
                        [`cognito-idp.${AWS_CONFIG.region}.amazonaws.com/${AWS_CONFIG.cognito.userPoolId}`]: 
                            authManager.getJWTToken()
                    }
                })
            });

            console.log('AWS SDK configured successfully');
        } catch (error) {
            console.error('Failed to configure AWS SDK:', error);
        }
    }

    // 显示全局通知
    showNotification(type, message, duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        `;

        // 添加到页面
        document.body.appendChild(notification);

        // 关闭按钮事件
        notification.querySelector('.notification-close').addEventListener('click', () => {
            this.removeNotification(notification);
        });

        // 自动移除
        setTimeout(() => {
            this.removeNotification(notification);
        }, duration);

        // 动画显示
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
    }

    // 移除通知
    removeNotification(notification) {
        if (notification.parentNode) {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }
    }

    // 显示错误
    showError(message) {
        this.showNotification('error', message, 5000);
    }

    // 显示成功
    showSuccess(message) {
        this.showNotification('success', message, 3000);
    }

    // 显示信息
    showInfo(message) {
        this.showNotification('info', message, 4000);
    }

    // 获取当前用户
    getCurrentUser() {
        return authManager.getCurrentUser();
    }

    // 获取JWT令牌
    getJWTToken() {
        return authManager.getJWTToken();
    }

    // 登出
    logout() {
        // 清理管理器
        this.managers = {};
        this.managersInitialized = false;
        
        // 调用认证管理器登出
        authManager.logout();
        
        // 重置到欢迎页面
        this.showSection('welcome');
    }

    // 刷新令牌
    async refreshToken() {
        try {
            if (authManager.cognitoUser) {
                return new Promise((resolve, reject) => {
                    authManager.cognitoUser.getSession((err, session) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        
                        if (session.isValid()) {
                            authManager.session = session;
                            this.configureAWS();
                            resolve(session);
                        } else {
                            reject(new Error('Invalid session'));
                        }
                    });
                });
            } else {
                throw new Error('No authenticated user');
            }
        } catch (error) {
            console.error('Failed to refresh token:', error);
            this.logout();
            throw error;
        }
    }

    // 处理API错误
    handleApiError(error) {
        console.error('API Error:', error);
        
        if (error.status === 401 || error.status === 403) {
            // 令牌过期或无效，尝试刷新
            this.refreshToken().catch(() => {
                this.showError('Session expired. Please login again.');
                this.logout();
            });
        } else {
            this.showError(error.message || 'An unexpected error occurred.');
        }
    }
}

// 全局错误处理
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    if (window.app) {
        window.app.showError('An unexpected error occurred. Please refresh the page.');
    }
});

// 未处理的Promise错误
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    if (window.app) {
        window.app.handleApiError(event.reason);
    }
});

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BirdTagApp();
    console.log('BirdTag application initialized');
});

// 导出应用实例
window.BirdTagApp = BirdTagApp;
