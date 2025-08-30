# BirdTag System Architecture

## Overview
BirdTag是一个基于AWS云服务的无服务器鸟类媒体存储和标签系统。系统采用现代化的架构模式，提供安全、可扩展和高效的媒体文件管理解决方案。

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                Frontend (Web UI)                                │
│                           ┌─────────────────────────┐                          │
│                           │    Static Web App       │                          │
│                           │   (HTML/CSS/JavaScript) │                          │
│                           │   hosted on S3 +        │                          │
│                           │   CloudFront CDN        │                          │
│                           └─────────┬───────────────┘                          │
└─────────────────────────────────────┼─────────────────────────────────────────┘
                                      │
                              HTTPS/API Calls
                                      │
┌─────────────────────────────────────┼─────────────────────────────────────────┐
│                          AWS Cloud Services                                     │
│                                     │                                          │
│ ┌──────────────────┐               │               ┌──────────────────┐        │
│ │   Amazon Cognito │◄──────────────┼──────────────►│   API Gateway    │        │
│ │                  │               │               │                  │        │
│ │ • User Pool      │               │               │ • REST APIs      │        │
│ │ • Identity Pool  │               │               │ • Authorization  │        │
│ │ • Authentication │               │               │ • Rate Limiting  │        │
│ └──────────────────┘               │               └─────────┬────────┘        │
│                                     │                         │                 │
│                                     │                         │                 │
│ ┌──────────────────┐               │               ┌─────────▼────────┐        │
│ │   Amazon S3      │◄──────────────┼──────────────►│  AWS Lambda      │        │
│ │                  │               │               │                  │        │
│ │ • Media Storage  │               │               │ • File Processing│        │
│ │ • Thumbnails     │               │               │ • Bird Detection │        │
│ │ • Event Triggers │               │               │ • Tag Extraction │        │
│ └─────────┬────────┘               │               │ • Query Handling │        │
│           │                        │               └─────────┬────────┘        │
│           │S3 Events               │                         │                 │
│           │                        │                         │                 │
│           ▼                        │               ┌─────────▼────────┐        │
│ ┌──────────────────┐               │               │   Amazon SNS     │        │
│ │  Lambda Triggers │               │               │                  │        │
│ │                  │               │               │ • Notifications  │        │
│ │ • Auto Tagging   │               │               │ • Email Alerts   │        │
│ │ • Thumbnail Gen  │               │               │ • Topic Subs     │        │
│ │ • Metadata Store │               │               └──────────────────┘        │
│ └─────────┬────────┘               │                                           │
│           │                        │                                           │
│           │Store Metadata          │                                           │
│           ▼                        │                                           │
│ ┌──────────────────┐               │                                           │
│ │  Amazon DynamoDB │               │                                           │
│ │                  │               │                                           │
│ │ • File Metadata  │               │                                           │
│ │ • Bird Tags      │               │                                           │
│ │ • User Data      │               │                                           │
│ │ • Search Index   │               │                                           │
│ └──────────────────┘               │                                           │
│                                     │                                          │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend Layer
- **Static Web Application**: HTML5, CSS3, JavaScript (ES6+)
- **Hosting**: Amazon S3 with CloudFront CDN for global distribution
- **Responsive Design**: Mobile-first approach with modern UI/UX

### Authentication & Security
- **Amazon Cognito User Pools**: User registration, login, and profile management
- **Amazon Cognito Identity Pools**: Secure access to AWS resources
- **JWT Tokens**: Secure API communication
- **IAM Roles & Policies**: Fine-grained access control

### Storage Layer
- **Amazon S3**: Primary storage for bird media files (images, audio, video)
- **S3 Event Notifications**: Automatic triggers for file processing
- **Lifecycle Policies**: Automated archive and cost optimization

### Processing Layer
- **AWS Lambda Functions**:
  - **Upload Processor**: Validates and processes uploaded files
  - **Thumbnail Generator**: Creates image thumbnails using OpenCV
  - **Bird Detector**: ML model integration for species identification
  - **Query Handler**: Processes search requests and filters
  - **Tag Manager**: Handles manual tag operations

### Database Layer
- **Amazon DynamoDB**: NoSQL database for metadata storage
  - File metadata and S3 URLs
  - Bird species tags and counts
  - User preferences and settings
  - Search indexes for quick retrieval

### API Layer
- **Amazon API Gateway**: RESTful APIs for frontend communication
  - Authentication integration with Cognito
  - Request/response transformation
  - Throttling and monitoring

### Notification System
- **Amazon SNS**: Push notifications for new tagged content
  - Email subscriptions for specific bird species
  - Real-time updates for successful uploads
  - Error notifications for failed operations

## Data Flow

### Upload Workflow
1. User uploads file through web interface
2. Frontend authenticates with Cognito and gets temporary S3 credentials
3. File is uploaded directly to S3 bucket
4. S3 triggers Lambda function for processing
5. Lambda generates thumbnail (for images) and extracts bird tags using ML model
6. Metadata is stored in DynamoDB with S3 URLs
7. SNS notification sent to subscribed users if relevant species detected

### Search Workflow
1. User submits search query through web interface
2. API Gateway receives request and validates JWT token
3. Lambda function queries DynamoDB based on search criteria
4. Results filtered by bird species, counts, or file properties
5. Response includes thumbnail URLs and file metadata
6. Frontend displays results in responsive grid layout

### Management Workflow
1. User selects files and operations (add/remove tags, delete)
2. API Gateway validates permissions and forwards to Lambda
3. Lambda updates DynamoDB records and S3 objects as needed
4. Confirmation sent back to frontend with operation status

## Security Considerations

### Authentication
- Multi-factor authentication support
- Password complexity requirements
- Session management and token refresh

### Authorization
- Role-based access control (RBAC)
- Resource-level permissions
- API rate limiting and DDoS protection

### Data Protection
- Encryption at rest (S3, DynamoDB)
- Encryption in transit (HTTPS, TLS)
- Secure credential management

## Scalability Features

### Auto-scaling
- Lambda functions scale automatically with demand
- DynamoDB auto-scaling for read/write capacity
- CloudFront global edge locations

### Performance
- CDN caching for static assets
- DynamoDB Global Secondary Indexes for fast queries
- S3 Transfer Acceleration for global uploads

### Cost Optimization
- Pay-per-use pricing model
- S3 Intelligent Tiering for storage optimization
- Lambda provisioned concurrency for consistent performance

## Monitoring & Logging

### AWS CloudWatch
- Application logs and metrics
- Performance monitoring
- Error tracking and alerting

### AWS CloudTrail
- API call logging
- Security audit trails
- Compliance reporting

## Development & Deployment

### CI/CD Pipeline
- Git-based version control
- Automated testing and validation
- Infrastructure as Code (CloudFormation/CDK)

### Environment Management
- Development, staging, and production environments
- Configuration management
- Blue-green deployment strategies
