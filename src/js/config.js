// AWS Configuration
const AWS_CONFIG = {
    // 注意：这些配置需要根据实际的AWS资源进行替换
    region: 'us-east-1', // 根据实际部署区域修改
    
    // Cognito配置
    cognito: {
        userPoolId: 'us-east-1_XXXXXXXXX', // 替换为实际的User Pool ID
        clientId: 'xxxxxxxxxxxxxxxxxxxxxxxxxx', // 替换为实际的App Client ID
        domain: 'your-domain.auth.us-east-1.amazoncognito.com' // 替换为实际的Cognito域名
    },
    
    // S3配置
    s3: {
        bucket: 'your-birdtag-bucket', // 替换为实际的S3存储桶名称
        region: 'us-east-1'
    },
    
    // API Gateway配置
    api: {
        baseUrl: 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev', // 替换为实际的API Gateway URL
        endpoints: {
            upload: '/upload',
            search: '/search',
            manage: '/manage',
            delete: '/delete',
            notifications: '/notifications'
        }
    },
    
    // Lambda配置
    lambda: {
        functions: {
            uploadProcessor: 'birdtag-upload-processor',
            tagExtractor: 'birdtag-tag-extractor',
            queryHandler: 'birdtag-query-handler'
        }
    }
};

// 应用程序配置
const APP_CONFIG = {
    // 支持的文件类型
    supportedFileTypes: {
        images: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'],
        audio: ['.mp3', '.wav', '.m4a', '.aac', '.ogg'],
        video: ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm']
    },
    
    // 文件大小限制 (字节)
    maxFileSize: {
        image: 10 * 1024 * 1024, // 10MB
        audio: 50 * 1024 * 1024, // 50MB
        video: 100 * 1024 * 1024 // 100MB
    },
    
    // UI配置
    ui: {
        itemsPerPage: 12,
        thumbnailSize: 200,
        maxTagsDisplay: 5
    },
    
    // 默认设置
    defaults: {
        searchMethod: 'tags',
        minBirdCount: 1,
        notificationEnabled: false
    }
};

// 常见鸟类物种列表（用于自动完成）
const BIRD_SPECIES = [
    'crow', 'pigeon', 'sparrow', 'robin', 'blue jay', 'cardinal', 'eagle', 'hawk',
    'owl', 'parrot', 'finch', 'canary', 'woodpecker', 'hummingbird', 'swan', 'duck',
    'goose', 'seagull', 'pelican', 'flamingo', 'penguin', 'ostrich', 'peacock',
    'chicken', 'rooster', 'turkey', 'quail', 'pheasant', 'magpie', 'raven',
    'blackbird', 'thrush', 'warbler', 'wren', 'mockingbird', 'jay', 'kingfisher',
    'falcon', 'vulture', 'condor', 'crane', 'heron', 'ibis', 'stork'
];

// 错误消息配置
const ERROR_MESSAGES = {
    auth: {
        invalidCredentials: 'Invalid email or password. Please try again.',
        userNotFound: 'User not found. Please check your email address.',
        userNotConfirmed: 'Please confirm your email address before signing in.',
        passwordTooWeak: 'Password must be at least 8 characters with uppercase, lowercase, and numbers.',
        emailExists: 'An account with this email already exists.',
        networkError: 'Network error. Please check your connection and try again.',
        unknownError: 'An unexpected error occurred. Please try again later.'
    },
    upload: {
        fileTooLarge: 'File size exceeds the maximum limit.',
        unsupportedFormat: 'Unsupported file format.',
        uploadFailed: 'Failed to upload file. Please try again.',
        processingFailed: 'Failed to process uploaded file.',
        noFileSelected: 'Please select a file to upload.'
    },
    search: {
        noResults: 'No files found matching your search criteria.',
        invalidQuery: 'Invalid search query. Please check your inputs.',
        searchFailed: 'Search failed. Please try again.',
        noSpeciesSpecified: 'Please specify at least one bird species.'
    },
    manage: {
        noFilesSelected: 'Please select files to manage.',
        noTagsSpecified: 'Please specify tags for the operation.',
        operationFailed: 'Operation failed. Please try again.',
        invalidUrls: 'Some URLs are invalid or inaccessible.'
    }
};

// 成功消息配置
const SUCCESS_MESSAGES = {
    auth: {
        loginSuccess: 'Successfully logged in!',
        registerSuccess: 'Registration successful! Please check your email for verification.',
        logoutSuccess: 'Successfully logged out.'
    },
    upload: {
        uploadSuccess: 'File uploaded successfully!',
        processingComplete: 'File processed and tagged successfully!'
    },
    search: {
        searchComplete: 'Search completed successfully.',
        resultsFound: 'Found {count} matching files.'
    },
    manage: {
        tagsAdded: 'Tags added successfully!',
        tagsRemoved: 'Tags removed successfully!',
        filesDeleted: 'Files deleted successfully!',
        notificationSubscribed: 'Notification subscription created successfully!'
    }
};

// 导出配置对象（如果在模块环境中）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        AWS_CONFIG,
        APP_CONFIG,
        BIRD_SPECIES,
        ERROR_MESSAGES,
        SUCCESS_MESSAGES
    };
}
