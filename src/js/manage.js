// 管理功能类
class ManageManager {
    constructor() {
        this.currentAction = 'tags';
        this.init();
    }

    init() {
        this.initActionTabs();
        this.initTagManagement();
        this.initFileDelete();
        this.initNotifications();
    }

    // 初始化操作标签
    initActionTabs() {
        const actionTabs = document.querySelectorAll('.action-tab');
        const actionContents = document.querySelectorAll('.action-content');

        actionTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const action = tab.dataset.action;
                this.currentAction = action;

                // 更新标签状态
                actionTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                // 更新内容区域
                actionContents.forEach(content => {
                    content.classList.remove('active');
                    if (content.id === action + 'Action') {
                        content.classList.add('active');
                    }
                });
            });
        });
    }

    // 初始化标签管理
    initTagManagement() {
        // 添加标签按钮
        document.getElementById('addManageTagBtn').addEventListener('click', () => {
            this.addManageTagInput();
        });

        // 执行标签操作按钮
        document.getElementById('executeTagOperation').addEventListener('click', () => {
            this.executeTagOperation();
        });

        // 初始化移除标签事件
        this.initRemoveManageTagEvents();
    }

    // 添加管理标签输入框
    addManageTagInput() {
        const tagList = document.getElementById('manageTagList');
        const newInput = document.createElement('div');
        newInput.className = 'manage-tag-input';
        newInput.innerHTML = `
            <input type="text" placeholder="Species name" class="manage-species" list="birdSpeciesList">
            <input type="number" placeholder="Count" min="1" value="1" class="manage-count">
            <button type="button" class="remove-manage-tag"><i class="fas fa-times"></i></button>
        `;
        
        tagList.appendChild(newInput);
        this.initRemoveManageTagEvents();
        this.initAutocomplete(newInput.querySelector('.manage-species'));
    }

    // 初始化移除管理标签事件
    initRemoveManageTagEvents() {
        document.querySelectorAll('.remove-manage-tag').forEach(btn => {
            btn.removeEventListener('click', this.removeManageTagInput);
            btn.addEventListener('click', this.removeManageTagInput);
        });
    }

    // 移除管理标签输入框
    removeManageTagInput(e) {
        const tagList = document.getElementById('manageTagList');
        if (tagList.children.length > 1) {
            e.target.closest('.manage-tag-input').remove();
        }
    }

    // 初始化自动完成
    initAutocomplete(input) {
        let datalist = document.getElementById('birdSpeciesList');
        if (!datalist) {
            datalist = document.createElement('datalist');
            datalist.id = 'birdSpeciesList';
            BIRD_SPECIES.forEach(species => {
                const option = document.createElement('option');
                option.value = species;
                datalist.appendChild(option);
            });
            document.body.appendChild(datalist);
        }
        
        input.setAttribute('list', 'birdSpeciesList');
    }

    // 执行标签操作
    async executeTagOperation() {
        const fileUrls = this.parseFileUrls(document.getElementById('fileUrls').value);
        const operation = document.querySelector('input[name="operation"]:checked').value;
        const tags = this.collectManageTags();

        if (fileUrls.length === 0) {
            this.showError(ERROR_MESSAGES.manage.noFilesSelected);
            return;
        }

        if (tags.length === 0) {
            this.showError(ERROR_MESSAGES.manage.noTagsSpecified);
            return;
        }

        this.showLoading(true);

        try {
            const result = await this.performTagOperation(fileUrls, operation, tags);
            this.showManageResult('success', 
                operation === '1' ? SUCCESS_MESSAGES.manage.tagsAdded : SUCCESS_MESSAGES.manage.tagsRemoved
            );
            console.log('Tag operation result:', result);
        } catch (error) {
            this.showManageResult('error', error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // 收集管理标签
    collectManageTags() {
        const tagInputs = document.querySelectorAll('.manage-tag-input');
        const tags = [];

        tagInputs.forEach(input => {
            const species = input.querySelector('.manage-species').value.trim();
            const count = parseInt(input.querySelector('.manage-count').value);

            if (species && count > 0) {
                tags.push(`${species},${count}`);
            }
        });

        return tags;
    }

    // 执行标签操作API调用
    async performTagOperation(urls, operation, tags) {
        // 演示模式处理
        if (authManager.isDemoMode) {
            return await window.demoMode.manageTags(urls, operation, tags);
        }
        
        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/manage-tags`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: JSON.stringify({
                url: urls,
                operation: parseInt(operation),
                tags: tags
            })
        });

        if (!response.ok) {
            throw new Error(ERROR_MESSAGES.manage.operationFailed);
        }

        return await response.json();
    }

    // 初始化文件删除
    initFileDelete() {
        document.getElementById('executeDeleteOperation').addEventListener('click', () => {
            this.executeDeleteOperation();
        });
    }

    // 执行删除操作
    async executeDeleteOperation() {
        const fileUrls = this.parseFileUrls(document.getElementById('deleteFileUrls').value);

        if (fileUrls.length === 0) {
            this.showError(ERROR_MESSAGES.manage.noFilesSelected);
            return;
        }

        // 确认删除
        const confirmDelete = confirm(`Are you sure you want to delete ${fileUrls.length} file(s)? This action cannot be undone.`);
        if (!confirmDelete) {
            return;
        }

        this.showLoading(true);

        try {
            const result = await this.performDeleteOperation(fileUrls);
            this.showManageResult('success', SUCCESS_MESSAGES.manage.filesDeleted);
            
            // 清空输入框
            document.getElementById('deleteFileUrls').value = '';
            
            console.log('Delete operation result:', result);
        } catch (error) {
            this.showManageResult('error', error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // 执行删除操作API调用
    async performDeleteOperation(urls) {
        // 演示模式处理
        if (authManager.isDemoMode) {
            return await window.demoMode.deleteFiles(urls);
        }
        
        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/delete-files`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: JSON.stringify({
                urls: urls
            })
        });

        if (!response.ok) {
            throw new Error(ERROR_MESSAGES.manage.operationFailed);
        }

        return await response.json();
    }

    // 初始化通知
    initNotifications() {
        document.getElementById('subscribeBtn').addEventListener('click', () => {
            this.subscribeToNotifications();
        });
    }

    // 订阅通知
    async subscribeToNotifications() {
        const email = document.getElementById('notificationEmail').value.trim();
        const species = document.getElementById('notificationSpecies').value.trim();

        if (!email) {
            this.showError('Please enter your email address.');
            return;
        }

        if (!this.isValidEmail(email)) {
            this.showError('Please enter a valid email address.');
            return;
        }

        if (!species) {
            this.showError('Please specify bird species to monitor.');
            return;
        }

        this.showLoading(true);

        try {
            const result = await this.performNotificationSubscription(email, species);
            this.showManageResult('success', SUCCESS_MESSAGES.manage.notificationSubscribed);
            
            // 清空输入框
            document.getElementById('notificationEmail').value = '';
            document.getElementById('notificationSpecies').value = '';
            
            console.log('Notification subscription result:', result);
        } catch (error) {
            this.showManageResult('error', error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // 执行通知订阅API调用
    async performNotificationSubscription(email, species) {
        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/subscribe-notifications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: JSON.stringify({
                email: email,
                species: species.split(',').map(s => s.trim()),
                userId: authManager.cognitoUser.getUsername()
            })
        });

        if (!response.ok) {
            throw new Error('Failed to subscribe to notifications.');
        }

        return await response.json();
    }

    // 工具方法
    parseFileUrls(text) {
        if (!text) return [];
        
        return text.split('\n')
            .map(url => url.trim())
            .filter(url => url.length > 0)
            .filter(url => this.isValidUrl(url));
    }

    isValidUrl(string) {
        try {
            new URL(string);
            return string.includes('.s3.') && string.includes('.amazonaws.com');
        } catch (_) {
            return false;
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // UI方法
    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = show ? 'flex' : 'none';
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
        `;
        
        const manageContainer = document.querySelector('.manage-container');
        manageContainer.insertBefore(errorDiv, manageContainer.firstChild);
        
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    showManageResult(type, message) {
        const resultsContainer = document.getElementById('manageResults');
        
        const resultDiv = document.createElement('div');
        resultDiv.className = `${type}-message`;
        resultDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
        `;
        
        resultsContainer.appendChild(resultDiv);
        
        // 自动滚动到结果
        resultDiv.scrollIntoView({ behavior: 'smooth' });
        
        // 5秒后移除成功消息，错误消息保留更长时间
        const timeout = type === 'success' ? 3000 : 8000;
        setTimeout(() => {
            if (resultDiv.parentNode) {
                resultDiv.parentNode.removeChild(resultDiv);
            }
        }, timeout);
    }

    // 清除管理结果
    clearResults() {
        const resultsContainer = document.getElementById('manageResults');
        resultsContainer.innerHTML = '';
    }

    // 重置表单
    resetTagManagementForm() {
        document.getElementById('fileUrls').value = '';
        document.querySelector('input[name="operation"][value="1"]').checked = true;
        
        // 重置标签输入到一个
        const tagList = document.getElementById('manageTagList');
        tagList.innerHTML = `
            <div class="manage-tag-input">
                <input type="text" placeholder="Species name" class="manage-species" list="birdSpeciesList">
                <input type="number" placeholder="Count" min="1" value="1" class="manage-count">
                <button type="button" class="remove-manage-tag"><i class="fas fa-times"></i></button>
            </div>
        `;
        this.initRemoveManageTagEvents();
        this.initAutocomplete(tagList.querySelector('.manage-species'));
    }

    resetDeleteForm() {
        document.getElementById('deleteFileUrls').value = '';
    }

    resetNotificationForm() {
        document.getElementById('notificationEmail').value = '';
        document.getElementById('notificationSpecies').value = '';
    }
}

// 初始化管理器
let manageManager;

document.addEventListener('DOMContentLoaded', () => {
    manageManager = new ManageManager();
});

// 导出管理器
window.manageManager = manageManager;
