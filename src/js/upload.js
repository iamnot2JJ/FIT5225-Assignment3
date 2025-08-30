// 文件上传管理类
class UploadManager {
    constructor() {
        this.s3 = null;
        this.uploadQueue = [];
        this.maxConcurrentUploads = 3;
        this.activeUploads = 0;
        this.init();
    }

    init() {
        // 初始化S3客户端
        this.initS3Client();
        
        // 初始化上传区域事件
        this.initUploadArea();
    }

    // 初始化S3客户端
    initS3Client() {
        if (!authManager.session) {
            console.error('User not authenticated');
            return;
        }

        // 配置AWS SDK
        AWS.config.update({
            region: AWS_CONFIG.s3.region,
            credentials: new AWS.CognitoIdentityCredentials({
                IdentityPoolId: AWS_CONFIG.cognito.identityPoolId,
                Logins: {
                    [`cognito-idp.${AWS_CONFIG.region}.amazonaws.com/${AWS_CONFIG.cognito.userPoolId}`]: 
                        authManager.getJWTToken()
                }
            })
        });

        this.s3 = new AWS.S3({
            params: { Bucket: AWS_CONFIG.s3.bucket }
        });
    }

    // 初始化上传区域
    initUploadArea() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        // 拖拽事件
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = Array.from(e.dataTransfer.files);
            this.handleFileSelection(files);
        });

        // 文件选择事件
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            this.handleFileSelection(files);
        });

        // 点击上传区域
        uploadArea.addEventListener('click', () => {
            fileInput.click();
        });
    }

    // 处理文件选择
    handleFileSelection(files) {
        if (files.length === 0) {
            this.showError(ERROR_MESSAGES.upload.noFileSelected);
            return;
        }

        // 验证文件
        const validFiles = [];
        const errors = [];

        files.forEach(file => {
            const validation = this.validateFile(file);
            if (validation.valid) {
                validFiles.push(file);
            } else {
                errors.push(`${file.name}: ${validation.error}`);
            }
        });

        if (errors.length > 0) {
            this.showError(errors.join('\n'));
        }

        if (validFiles.length > 0) {
            this.uploadFiles(validFiles);
        }
    }

    // 验证文件
    validateFile(file) {
        const fileType = this.getFileType(file);
        const maxSize = APP_CONFIG.maxFileSize[fileType];

        if (!fileType) {
            return {
                valid: false,
                error: ERROR_MESSAGES.upload.unsupportedFormat
            };
        }

        if (file.size > maxSize) {
            return {
                valid: false,
                error: ERROR_MESSAGES.upload.fileTooLarge
            };
        }

        return { valid: true };
    }

    // 获取文件类型
    getFileType(file) {
        const extension = '.' + file.name.split('.').pop().toLowerCase();
        
        if (APP_CONFIG.supportedFileTypes.images.includes(extension)) {
            return 'image';
        } else if (APP_CONFIG.supportedFileTypes.audio.includes(extension)) {
            return 'audio';
        } else if (APP_CONFIG.supportedFileTypes.video.includes(extension)) {
            return 'video';
        }
        
        return null;
    }

    // 上传文件
    async uploadFiles(files) {
        // 添加到上传队列
        files.forEach(file => {
            const uploadItem = {
                file,
                id: this.generateUploadId(),
                progress: 0,
                status: 'pending'
            };
            this.uploadQueue.push(uploadItem);
        });

        // 开始上传
        this.processUploadQueue();
        
        // 显示上传进度区域
        this.showUploadProgress();
    }

    // 处理上传队列
    async processUploadQueue() {
        while (this.uploadQueue.length > 0 && this.activeUploads < this.maxConcurrentUploads) {
            const uploadItem = this.uploadQueue.shift();
            this.activeUploads++;
            
            try {
                await this.uploadSingleFile(uploadItem);
            } catch (error) {
                console.error('Upload error:', error);
                this.showUploadResult(uploadItem, false, error.message);
            }
            
            this.activeUploads--;
            
            // 继续处理队列
            if (this.uploadQueue.length > 0) {
                this.processUploadQueue();
            }
        }
    }

    // 上传单个文件
    async uploadSingleFile(uploadItem) {
        const { file, id } = uploadItem;
        
        // 演示模式处理
        if (authManager.isDemoMode) {
            try {
                // 模拟上传进度
                for (let progress = 0; progress <= 100; progress += 10) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                    this.updateUploadProgress(id, progress);
                }
                
                const result = await window.demoMode.uploadFile(file);
                this.showUploadResult(uploadItem, true, `演示上传成功: ${result.species.map(s => `${s.name}(${s.count})`).join(', ')}`);
                return;
            } catch (error) {
                throw new Error(`演示上传失败: ${error.message}`);
            }
        }
        const key = this.generateS3Key(file);

        // 创建上传参数
        const uploadParams = {
            Key: key,
            Body: file,
            ContentType: file.type,
            Metadata: {
                'original-name': file.name,
                'upload-time': new Date().toISOString(),
                'user-id': authManager.cognitoUser.getUsername()
            }
        };

        try {
            // 使用S3的managedUpload进行上传
            const upload = this.s3.upload(uploadParams);
            
            // 监听上传进度
            upload.on('httpUploadProgress', (progress) => {
                const percentage = Math.round((progress.loaded / progress.total) * 100);
                this.updateUploadProgress(id, percentage);
            });

            // 等待上传完成
            const result = await upload.promise();
            
            // 触发Lambda处理
            await this.triggerProcessing(result.Location, file);
            
            this.showUploadResult(uploadItem, true, 'Upload completed successfully');
            
        } catch (error) {
            throw new Error(`Upload failed: ${error.message}`);
        }
    }

    // 生成S3键名
    generateS3Key(file) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileType = this.getFileType(file);
        const userId = authManager.cognitoUser.getUsername();
        const randomId = Math.random().toString(36).substring(7);
        
        return `uploads/${fileType}/${userId}/${timestamp}-${randomId}-${file.name}`;
    }

    // 生成上传ID
    generateUploadId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(7);
    }

    // 触发文件处理
    async triggerProcessing(s3Url, file) {
        try {
            const response = await fetch(`${AWS_CONFIG.api.baseUrl}/process`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authManager.getJWTToken()}`
                },
                body: JSON.stringify({
                    s3Url: s3Url,
                    fileName: file.name,
                    fileType: this.getFileType(file),
                    fileSize: file.size
                })
            });

            if (!response.ok) {
                throw new Error('Processing trigger failed');
            }

            const result = await response.json();
            console.log('Processing triggered:', result);
            
        } catch (error) {
            console.error('Failed to trigger processing:', error);
            // 不阻止上传，只是记录错误
        }
    }

    // 显示上传进度
    showUploadProgress() {
        const progressContainer = document.getElementById('uploadProgress');
        progressContainer.style.display = 'block';
    }

    // 更新上传进度
    updateUploadProgress(uploadId, percentage) {
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = `${percentage}%`;
    }

    // 显示上传结果
    showUploadResult(uploadItem, success, message) {
        const resultsContainer = document.getElementById('uploadResults');
        
        const resultDiv = document.createElement('div');
        resultDiv.className = `upload-result ${success ? 'success' : 'error'}`;
        resultDiv.innerHTML = `
            <i class="fas fa-${success ? 'check-circle' : 'exclamation-circle'}"></i>
            <div class="result-content">
                <strong>${uploadItem.file.name}</strong>
                <p>${message}</p>
            </div>
        `;
        
        resultsContainer.appendChild(resultDiv);
        
        // 自动滚动到最新结果
        resultDiv.scrollIntoView({ behavior: 'smooth' });
    }

    // 显示错误
    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
        `;
        
        const uploadContainer = document.querySelector('.upload-container');
        uploadContainer.insertBefore(errorDiv, uploadContainer.firstChild);
        
        // 3秒后移除
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 3000);
    }

    // 清除上传结果
    clearResults() {
        const resultsContainer = document.getElementById('uploadResults');
        resultsContainer.innerHTML = '';
        
        const progressContainer = document.getElementById('uploadProgress');
        progressContainer.style.display = 'none';
        
        // 重置进度
        document.getElementById('progressFill').style.width = '0%';
        document.getElementById('progressText').textContent = '0%';
    }
}

// 初始化上传管理器
let uploadManager;

// 在认证成功后初始化上传管理器
document.addEventListener('DOMContentLoaded', () => {
    // 监听认证状态变化
    const checkAuth = setInterval(() => {
        if (authManager.session && authManager.session.isValid()) {
            if (!uploadManager) {
                uploadManager = new UploadManager();
            }
            clearInterval(checkAuth);
        }
    }, 100);
});

// 导出上传管理器
window.uploadManager = uploadManager;
