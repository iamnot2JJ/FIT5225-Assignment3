// 演示模式 - 用于在没有AWS后端时展示功能
class DemoMode {
    constructor() {
        this.isDemoMode = true;
        this.demoUsers = new Map();
        this.currentUser = null;
        this.demoFiles = [];
        this.init();
    }

    init() {
        // 添加一些演示用户
        this.demoUsers.set('demo@birdtag.com', {
            email: 'demo@birdtag.com',
            password: 'Demo123!',
            firstName: 'Demo',
            lastName: 'User',
            id: 'demo-user-001'
        });

        // 添加一些演示文件数据
        this.demoFiles = [
            {
                id: 'file001',
                name: 'robin_backyard.jpg',
                url: 'https://demo.s3.amazonaws.com/robin_backyard.jpg',
                thumbnail: 'https://demo.s3.amazonaws.com/robin_backyard_thumb.jpg',
                species: [{ name: 'robin', count: 2 }],
                uploadDate: new Date('2024-12-01'),
                fileType: 'image'
            },
            {
                id: 'file002',
                name: 'crow_park.jpg',
                url: 'https://demo.s3.amazonaws.com/crow_park.jpg',
                thumbnail: 'https://demo.s3.amazonaws.com/crow_park_thumb.jpg',
                species: [{ name: 'crow', count: 1 }, { name: 'pigeon', count: 3 }],
                uploadDate: new Date('2024-12-02'),
                fileType: 'image'
            },
            {
                id: 'file003',
                name: 'eagle_mountain.mp4',
                url: 'https://demo.s3.amazonaws.com/eagle_mountain.mp4',
                thumbnail: 'https://demo.s3.amazonaws.com/eagle_mountain_thumb.jpg',
                species: [{ name: 'eagle', count: 1 }],
                uploadDate: new Date('2024-12-03'),
                fileType: 'video'
            }
        ];

        console.log('🎭 演示模式已启动！');
        console.log('📝 演示账户: demo@birdtag.com / Demo123!');
    }

    // 模拟用户注册
    async register(email, password, firstName, lastName) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                if (this.demoUsers.has(email)) {
                    reject(new Error('用户已存在'));
                    return;
                }

                const user = {
                    email,
                    password,
                    firstName,
                    lastName,
                    id: 'demo-user-' + Date.now()
                };

                this.demoUsers.set(email, user);
                
                console.log('✅ 演示注册成功:', email);
                resolve({
                    user: { getUsername: () => email },
                    userConfirmed: false
                });
            }, 1000);
        });
    }

    // 模拟用户登录
    async login(email, password) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const user = this.demoUsers.get(email);
                
                if (!user || user.password !== password) {
                    reject(new Error('邮箱或密码错误'));
                    return;
                }

                this.currentUser = user;
                
                const mockSession = {
                    isValid: () => true,
                    getIdToken: () => ({
                        getJwtToken: () => 'demo-jwt-token-' + Date.now()
                    })
                };

                console.log('✅ 演示登录成功:', email);
                resolve(mockSession);
            }, 1500);
        });
    }

    // 模拟文件上传
    async uploadFile(file) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const mockFile = {
                    id: 'demo-file-' + Date.now(),
                    name: file.name,
                    url: 'https://demo.s3.amazonaws.com/' + file.name,
                    thumbnail: 'https://demo.s3.amazonaws.com/' + file.name.replace(/\.[^/.]+$/, '_thumb.jpg'),
                    species: this.generateRandomSpecies(),
                    uploadDate: new Date(),
                    fileType: this.getFileType(file.name)
                };

                this.demoFiles.push(mockFile);
                
                console.log('✅ 演示上传成功:', mockFile);
                resolve(mockFile);
            }, 2000);
        });
    }

    // 模拟搜索
    async search(criteria) {
        return new Promise((resolve) => {
            setTimeout(() => {
                let results = [...this.demoFiles];

                if (criteria.tags) {
                    results = results.filter(file => {
                        return Object.entries(criteria.tags).every(([species, minCount]) => {
                            const fileSpecies = file.species.find(s => s.name.toLowerCase() === species.toLowerCase());
                            return fileSpecies && fileSpecies.count >= minCount;
                        });
                    });
                }

                const response = {
                    links: results.map(file => file.thumbnail || file.url),
                    files: results
                };

                console.log('🔍 演示搜索结果:', response);
                resolve(response);
            }, 1000);
        });
    }

    // 模拟标签管理
    async manageTags(urls, operation, tags) {
        return new Promise((resolve) => {
            setTimeout(() => {
                console.log('🏷️ 演示标签管理:', { urls, operation, tags });
                resolve({ success: true, message: '标签操作完成' });
            }, 1000);
        });
    }

    // 模拟文件删除
    async deleteFiles(urls) {
        return new Promise((resolve) => {
            setTimeout(() => {
                urls.forEach(url => {
                    const index = this.demoFiles.findIndex(file => file.url === url || file.thumbnail === url);
                    if (index !== -1) {
                        this.demoFiles.splice(index, 1);
                    }
                });
                
                console.log('🗑️ 演示删除完成:', urls);
                resolve({ success: true, message: '文件删除完成' });
            }, 1000);
        });
    }

    // 工具方法
    generateRandomSpecies() {
        const commonSpecies = ['robin', 'crow', 'pigeon', 'sparrow', 'blue jay', 'cardinal'];
        const count = Math.floor(Math.random() * 3) + 1;
        const species = [];
        
        for (let i = 0; i < count; i++) {
            const randomSpecies = commonSpecies[Math.floor(Math.random() * commonSpecies.length)];
            const randomCount = Math.floor(Math.random() * 3) + 1;
            
            if (!species.find(s => s.name === randomSpecies)) {
                species.push({ name: randomSpecies, count: randomCount });
            }
        }
        
        return species;
    }

    getFileType(filename) {
        const ext = filename.toLowerCase().split('.').pop();
        if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext)) return 'image';
        if (['mp3', 'wav', 'm4a', 'aac', 'ogg'].includes(ext)) return 'audio';
        if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(ext)) return 'video';
        return 'unknown';
    }

    getCurrentUser() {
        return this.currentUser ? {
            getUsername: () => this.currentUser.email
        } : null;
    }

    getJWTToken() {
        return this.currentUser ? 'demo-jwt-token-' + Date.now() : null;
    }
}

// 创建全局演示模式实例
window.demoMode = new DemoMode();
