// 搜索管理类
class SearchManager {
    constructor() {
        this.currentMethod = 'tags';
        this.searchCache = new Map();
        this.init();
    }

    init() {
        this.initSearchEvents();
    }

    // 初始化搜索事件
    initSearchEvents() {
        // 搜索方法切换
        document.querySelectorAll('.search-method').forEach(method => {
            const header = method.querySelector('h3');
            header.addEventListener('click', () => {
                this.switchSearchMethod(method.dataset.method);
            });
        });

        // 标签搜索
        this.initTagSearch();
        
        // 文件搜索
        this.initFileSearch();
        
        // URL搜索
        this.initUrlSearch();
    }

    // 切换搜索方法
    switchSearchMethod(method) {
        // 更新当前方法
        this.currentMethod = method;
        
        // 更新UI
        document.querySelectorAll('.search-method').forEach(m => {
            m.classList.remove('active');
        });
        
        document.querySelector(`[data-method="${method}"]`).classList.add('active');
    }

    // 初始化标签搜索
    initTagSearch() {
        // 添加标签按钮
        document.getElementById('addTagBtn').addEventListener('click', () => {
            this.addTagInput();
        });

        // 搜索按钮
        document.getElementById('searchTagsBtn').addEventListener('click', () => {
            this.performTagSearch();
        });

        // 初始化移除按钮事件
        this.initRemoveTagEvents();
    }

    // 添加标签输入框
    addTagInput() {
        const tagInputs = document.getElementById('tagInputs');
        const newGroup = document.createElement('div');
        newGroup.className = 'tag-input-group';
        newGroup.innerHTML = `
            <input type="text" placeholder="Bird species (e.g., crow)" class="species-input" list="birdSpeciesList">
            <input type="number" placeholder="Min count" min="1" value="1" class="count-input">
            <button type="button" class="remove-tag"><i class="fas fa-times"></i></button>
        `;
        
        tagInputs.appendChild(newGroup);
        this.initRemoveTagEvents();
        this.initAutocomplete(newGroup.querySelector('.species-input'));
    }

    // 初始化移除标签事件
    initRemoveTagEvents() {
        document.querySelectorAll('.remove-tag').forEach(btn => {
            btn.removeEventListener('click', this.removeTagInput);
            btn.addEventListener('click', this.removeTagInput);
        });
    }

    // 移除标签输入框
    removeTagInput(e) {
        const tagInputs = document.getElementById('tagInputs');
        if (tagInputs.children.length > 1) {
            e.target.closest('.tag-input-group').remove();
        }
    }

    // 初始化自动完成
    initAutocomplete(input) {
        // 创建数据列表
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

    // 执行标签搜索
    async performTagSearch() {
        const tagGroups = document.querySelectorAll('.tag-input-group');
        const searchParams = {};
        
        // 收集搜索参数
        tagGroups.forEach(group => {
            const species = group.querySelector('.species-input').value.trim();
            const count = parseInt(group.querySelector('.count-input').value);
            
            if (species && count > 0) {
                searchParams[species.toLowerCase()] = count;
            }
        });

        if (Object.keys(searchParams).length === 0) {
            this.showError(ERROR_MESSAGES.search.noSpeciesSpecified);
            return;
        }

        this.showLoading(true);
        
        try {
            const results = await this.searchByTags(searchParams);
            this.displayResults(results);
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // 初始化文件搜索
    initFileSearch() {
        const fileSearchArea = document.getElementById('fileSearchArea');
        const fileInput = document.getElementById('searchFileInput');
        
        // 拖拽事件
        fileSearchArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileSearchArea.style.borderColor = '#27ae60';
        });

        fileSearchArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            fileSearchArea.style.borderColor = '#3498db';
        });

        fileSearchArea.addEventListener('drop', (e) => {
            e.preventDefault();
            fileSearchArea.style.borderColor = '#3498db';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileSearch(files[0]);
            }
        });

        // 文件选择事件
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSearch(e.target.files[0]);
            }
        });

        // 搜索按钮
        document.getElementById('searchFileBtn').addEventListener('click', () => {
            if (fileInput.files.length > 0) {
                this.handleFileSearch(fileInput.files[0]);
            } else {
                this.showError('Please select a file first.');
            }
        });
    }

    // 处理文件搜索
    async handleFileSearch(file) {
        if (!this.validateSearchFile(file)) {
            return;
        }

        this.showLoading(true);
        
        try {
            // 上传文件到临时位置进行处理
            const tags = await this.extractTagsFromFile(file);
            
            // 使用提取的标签搜索
            const results = await this.searchByExtractedTags(tags);
            this.displayResults(results);
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // 验证搜索文件
    validateSearchFile(file) {
        const extension = '.' + file.name.split('.').pop().toLowerCase();
        const allTypes = [
            ...APP_CONFIG.supportedFileTypes.images,
            ...APP_CONFIG.supportedFileTypes.audio,
            ...APP_CONFIG.supportedFileTypes.video
        ];
        
        if (!allTypes.includes(extension)) {
            this.showError(ERROR_MESSAGES.upload.unsupportedFormat);
            return false;
        }
        
        return true;
    }

    // 初始化URL搜索
    initUrlSearch() {
        document.getElementById('searchUrlBtn').addEventListener('click', () => {
            this.performUrlSearch();
        });
    }

    // 执行URL搜索
    async performUrlSearch() {
        const url = document.getElementById('thumbnailUrl').value.trim();
        
        if (!url) {
            this.showError('Please enter a thumbnail URL.');
            return;
        }

        if (!this.isValidS3Url(url)) {
            this.showError('Please enter a valid S3 URL.');
            return;
        }

        this.showLoading(true);
        
        try {
            const fullImageUrl = await this.getFullImageUrl(url);
            this.displayUrlResult(fullImageUrl);
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // API调用方法
    async searchByTags(tags) {
        // 演示模式处理
        if (authManager.isDemoMode) {
            return await window.demoMode.search({ tags });
        }
        
        const cacheKey = JSON.stringify(tags);
        if (this.searchCache.has(cacheKey)) {
            return this.searchCache.get(cacheKey);
        }

        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/search`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: JSON.stringify({ tags })
        });

        if (!response.ok) {
            throw new Error(ERROR_MESSAGES.search.searchFailed);
        }

        const results = await response.json();
        this.searchCache.set(cacheKey, results);
        
        return results;
    }

    async extractTagsFromFile(file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('action', 'extract_tags');

        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/analyze`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error('Failed to extract tags from file.');
        }

        const result = await response.json();
        return result.tags;
    }

    async searchByExtractedTags(tags) {
        const searchParams = {};
        tags.forEach(tag => {
            searchParams[tag.species] = tag.count || 1;
        });
        
        return await this.searchByTags(searchParams);
    }

    async getFullImageUrl(thumbnailUrl) {
        const response = await fetch(`${AWS_CONFIG.api.baseUrl}/get-full-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authManager.getJWTToken()}`
            },
            body: JSON.stringify({ thumbnailUrl })
        });

        if (!response.ok) {
            throw new Error('Failed to get full image URL.');
        }

        const result = await response.json();
        return result.fullImageUrl;
    }

    // 工具方法
    isValidS3Url(url) {
        return url.includes('.s3.') && url.includes('.amazonaws.com');
    }

    // 显示结果
    displayResults(results) {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = '';

        if (!results.links || results.links.length === 0) {
            this.showNoResults();
            return;
        }

        // 创建结果网格
        results.links.forEach(link => {
            const resultItem = this.createResultItem(link);
            resultsContainer.appendChild(resultItem);
        });

        // 显示结果统计
        this.showResultsCount(results.links.length);
    }

    displayUrlResult(fullImageUrl) {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = '';
        
        const resultItem = this.createResultItem(fullImageUrl, 'Full Image');
        resultsContainer.appendChild(resultItem);
    }

    createResultItem(url, title = null) {
        const div = document.createElement('div');
        div.className = 'result-item';
        
        const isImage = this.isImageUrl(url);
        const displayTitle = title || this.extractFilenameFromUrl(url);
        
        div.innerHTML = `
            ${isImage ? 
                `<img src="${url}" alt="${displayTitle}" class="result-image" onerror="this.src='src/assets/placeholder.png'">` :
                `<div class="result-placeholder">
                    <i class="fas fa-${this.getFileIcon(url)}"></i>
                    <span>Media File</span>
                </div>`
            }
            <div class="result-content">
                <h4>${displayTitle}</h4>
                <div class="result-actions">
                    <button class="result-action" onclick="window.open('${url}', '_blank')" title="View/Download">
                        <i class="fas fa-external-link-alt"></i>
                    </button>
                    <button class="result-action" onclick="this.copyToClipboard('${url}')" title="Copy URL">
                        <i class="fas fa-copy"></i>
                    </button>
                </div>
            </div>
        `;
        
        return div;
    }

    isImageUrl(url) {
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
        return imageExtensions.some(ext => url.toLowerCase().includes(ext));
    }

    getFileIcon(url) {
        const audioExtensions = ['.mp3', '.wav', '.m4a', '.aac'];
        const videoExtensions = ['.mp4', '.avi', '.mov', '.wmv'];
        
        if (audioExtensions.some(ext => url.toLowerCase().includes(ext))) {
            return 'music';
        } else if (videoExtensions.some(ext => url.toLowerCase().includes(ext))) {
            return 'video';
        }
        return 'file';
    }

    extractFilenameFromUrl(url) {
        try {
            const urlObj = new URL(url);
            const filename = urlObj.pathname.split('/').pop();
            return filename || 'Unknown File';
        } catch {
            return 'Unknown File';
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showSuccess('URL copied to clipboard!');
        }).catch(() => {
            // 备用方法
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showSuccess('URL copied to clipboard!');
        });
    }

    showNoResults() {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <h3>No Results Found</h3>
                <p>Try adjusting your search criteria or using different tags.</p>
            </div>
        `;
    }

    showResultsCount(count) {
        const message = SUCCESS_MESSAGES.search.resultsFound.replace('{count}', count);
        this.showSuccess(message);
    }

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
        
        const searchContainer = document.querySelector('.search-container');
        searchContainer.insertBefore(errorDiv, searchContainer.firstChild);
        
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        
        const searchContainer = document.querySelector('.search-container');
        searchContainer.insertBefore(successDiv, searchContainer.firstChild);
        
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 3000);
    }
}

// 初始化搜索管理器
let searchManager;

document.addEventListener('DOMContentLoaded', () => {
    searchManager = new SearchManager();
});

// 导出搜索管理器
window.searchManager = searchManager;
