# AWS配置部署指南

## 前提条件
1. AWS Academy账户或AWS账户
2. AWS CLI已安装并配置
3. Node.js和npm已安装（用于前端构建）
4. 基本的AWS服务知识

## 步骤1: AWS Cognito配置

### 1.1 创建User Pool
```bash
aws cognito-idp create-user-pool \
    --pool-name "birdtag-user-pool" \
    --policies "PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true}" \
    --auto-verified-attributes email \
    --username-attributes email
```

### 1.2 创建User Pool Client
```bash
aws cognito-idp create-user-pool-client \
    --user-pool-id <USER_POOL_ID> \
    --client-name "birdtag-web-client" \
    --no-generate-secret \
    --supported-identity-providers COGNITO \
    --callback-urls "https://your-domain.com/callback" \
    --logout-urls "https://your-domain.com/logout"
```

### 1.3 创建Identity Pool
```bash
aws cognito-identity create-identity-pool \
    --identity-pool-name "birdtag_identity_pool" \
    --allow-unauthenticated-identities \
    --cognito-identity-providers ProviderName=cognito-idp.<region>.amazonaws.com/<USER_POOL_ID>,ClientId=<CLIENT_ID>
```

## 步骤2: S3存储桶配置

### 2.1 创建主存储桶
```bash
aws s3 mb s3://birdtag-media-storage-<unique-suffix>
```

### 2.2 配置S3存储桶策略
```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "AllowAuthenticatedUsers",
            "Effect": "Allow",
            "Principal": {
                "Federated": "cognito-identity.amazonaws.com"
            },
            "Action": [
                "s3:GetObject",
                "s3:PutObject",
                "s3:DeleteObject"
            ],
            "Resource": "arn:aws:s3:::birdtag-media-storage-<unique-suffix>/*",
            "Condition": {
                "StringEquals": {
                    "cognito-identity.amazonaws.com:aud": "<IDENTITY_POOL_ID>"
                }
            }
        }
    ]
}
```

### 2.3 配置CORS策略
```json
[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "POST", "PUT", "DELETE"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": ["ETag"],
        "MaxAgeSeconds": 3000
    }
]
```

## 步骤3: DynamoDB表创建

### 3.1 文件元数据表
```bash
aws dynamodb create-table \
    --table-name birdtag-file-metadata \
    --attribute-definitions \
        AttributeName=fileId,AttributeType=S \
        AttributeName=userId,AttributeType=S \
    --key-schema \
        AttributeName=fileId,KeyType=HASH \
    --global-secondary-indexes \
        IndexName=UserIdIndex,KeySchema=[{AttributeName=userId,KeyType=HASH}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5} \
    --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```

### 3.2 标签索引表
```bash
aws dynamodb create-table \
    --table-name birdtag-species-index \
    --attribute-definitions \
        AttributeName=species,AttributeType=S \
        AttributeName=fileId,AttributeType=S \
    --key-schema \
        AttributeName=species,KeyType=HASH \
        AttributeName=fileId,KeyType=RANGE \
    --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```

## 步骤4: Lambda函数部署

### 4.1 文件处理Lambda
创建 `lambda-deployment/upload-processor/index.js`:
```javascript
const AWS = require('aws-sdk');
const sharp = require('sharp');

exports.handler = async (event) => {
    // 文件处理逻辑
    console.log('Processing file:', event);
    
    // 这里需要集成实际的鸟类识别模型
    // 示例返回
    return {
        statusCode: 200,
        body: JSON.stringify({
            message: 'File processed successfully',
            tags: ['crow', 'pigeon'] // 示例标签
        })
    };
};
```

### 4.2 部署命令
```bash
cd lambda-deployment/upload-processor
zip -r upload-processor.zip .
aws lambda create-function \
    --function-name birdtag-upload-processor \
    --runtime nodejs18.x \
    --role arn:aws:iam::<ACCOUNT_ID>:role/lambda-execution-role \
    --handler index.handler \
    --zip-file fileb://upload-processor.zip
```

## 步骤5: API Gateway配置

### 5.1 创建REST API
```bash
aws apigateway create-rest-api \
    --name "birdtag-api" \
    --description "BirdTag Media Storage API"
```

### 5.2 配置Cognito授权器
```bash
aws apigateway create-authorizer \
    --rest-api-id <API_ID> \
    --name "cognito-authorizer" \
    --type COGNITO_USER_POOLS \
    --provider-arns arn:aws:cognito-idp:<region>:<account>:userpool/<USER_POOL_ID>
```

## 步骤6: SNS通知配置

### 6.1 创建SNS主题
```bash
aws sns create-topic --name birdtag-notifications
```

### 6.2 配置邮件订阅
```bash
aws sns subscribe \
    --topic-arn arn:aws:sns:<region>:<account>:birdtag-notifications \
    --protocol email \
    --notification-endpoint your-email@example.com
```

## 步骤7: 前端部署

### 7.1 更新配置文件
编辑 `src/js/config.js`，更新实际的AWS资源ID：

```javascript
const AWS_CONFIG = {
    region: 'us-east-1', // 你的AWS区域
    cognito: {
        userPoolId: 'us-east-1_XXXXXXXXX', // 实际User Pool ID
        clientId: 'xxxxxxxxxxxxxxxxxxxxxxxxxx', // 实际Client ID
        identityPoolId: 'us-east-1:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' // 实际Identity Pool ID
    },
    s3: {
        bucket: 'birdtag-media-storage-<your-suffix>', // 实际存储桶名称
        region: 'us-east-1'
    },
    api: {
        baseUrl: 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev' // 实际API Gateway URL
    }
};
```

### 7.2 部署到S3
```bash
# 构建前端（如果需要）
npm run build

# 同步到S3存储桶
aws s3 sync . s3://your-frontend-bucket --exclude ".git/*" --exclude "node_modules/*"

# 启用静态网站托管
aws s3 website s3://your-frontend-bucket --index-document index.html
```

## 步骤8: CloudFront配置（可选）

### 8.1 创建CloudFront分发
```bash
aws cloudfront create-distribution \
    --distribution-config '{
        "CallerReference": "birdtag-'$(date +%s)'",
        "Origins": {
            "Quantity": 1,
            "Items": [{
                "Id": "S3-birdtag-frontend",
                "DomainName": "your-frontend-bucket.s3.amazonaws.com",
                "S3OriginConfig": {
                    "OriginAccessIdentity": ""
                }
            }]
        },
        "DefaultCacheBehavior": {
            "TargetOriginId": "S3-birdtag-frontend",
            "ViewerProtocolPolicy": "redirect-to-https",
            "TrustedSigners": {
                "Enabled": false,
                "Quantity": 0
            },
            "ForwardedValues": {
                "QueryString": false,
                "Cookies": {"Forward": "none"}
            }
        },
        "Comment": "BirdTag Frontend Distribution",
        "Enabled": true
    }'
```

## 环境变量和密钥管理

### Lambda环境变量
```bash
aws lambda update-function-configuration \
    --function-name birdtag-upload-processor \
    --environment Variables='{
        "DYNAMODB_TABLE":"birdtag-file-metadata",
        "S3_BUCKET":"birdtag-media-storage-<suffix>",
        "SNS_TOPIC_ARN":"arn:aws:sns:<region>:<account>:birdtag-notifications"
    }'
```

## 测试部署

### 1. 功能测试
- 用户注册和登录
- 文件上传
- 标签生成
- 搜索功能
- 通知发送

### 2. 性能测试
- 上传速度测试
- 查询响应时间
- 并发用户测试

### 3. 安全测试
- 认证绕过测试
- 权限提升测试
- 数据泄露测试

## 监控和日志

### CloudWatch配置
```bash
# 为Lambda函数启用详细监控
aws logs create-log-group --log-group-name /aws/lambda/birdtag-upload-processor

# 设置告警
aws cloudwatch put-metric-alarm \
    --alarm-name "BirdTag-HighErrorRate" \
    --alarm-description "Alert when error rate is high" \
    --metric-name Errors \
    --namespace AWS/Lambda \
    --statistic Sum \
    --period 300 \
    --threshold 5 \
    --comparison-operator GreaterThanThreshold
```

## 故障排除

### 常见问题
1. **CORS错误**: 检查S3和API Gateway的CORS配置
2. **认证失败**: 验证Cognito配置和JWT令牌
3. **上传失败**: 检查S3权限和存储桶策略
4. **Lambda超时**: 增加超时时间和内存分配

### 调试工具
- AWS CloudWatch Logs
- AWS X-Ray跟踪
- 浏览器开发者工具
- Postman API测试

## 成本优化建议

1. **S3智能分层**: 自动将不常访问的文件移至低成本存储类
2. **Lambda预留并发**: 对于高频功能配置预留并发
3. **DynamoDB按需计费**: 根据实际使用情况选择计费模式
4. **CloudFront缓存**: 优化缓存策略减少源站请求

## 安全最佳实践

1. **最小权限原则**: IAM角色只授予必要权限
2. **数据加密**: 启用S3和DynamoDB的静态加密
3. **网络安全**: 使用VPC和安全组限制访问
4. **审计日志**: 启用CloudTrail记录所有API调用
