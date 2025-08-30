# BirdTag - AWS Serverless Media Storage System

A web-based user interface for the BirdTag system that allows users to upload bird media files, search by tags, and manage their bird observations with automatic AI-powered species identification.

## Features

- 🔐 **AWS Cognito Authentication**: Secure user registration and login
- 📁 **File Upload**: Upload images, audio, and video files of birds
- 🏷️ **Auto-Tagging**: Automatic bird species detection using ML models
- 🔍 **Advanced Search**: Query files by bird species, tags, and counts
- 🖼️ **Thumbnail Preview**: View image thumbnails in search results
- 📧 **Notifications**: Email alerts for new tagged content
- 🗂️ **Bulk Operations**: Add/remove tags from multiple files

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Authentication**: AWS Cognito
- **Storage**: AWS S3
- **Backend**: AWS Lambda + API Gateway
- **Database**: AWS DynamoDB
- **Notifications**: AWS SNS

## Architecture

The system follows a serverless architecture pattern using AWS services:
- Frontend hosted on S3 with CloudFront distribution
- User authentication via Cognito User Pools
- File processing through Lambda functions triggered by S3 events
- RESTful APIs via API Gateway
- NoSQL data storage in DynamoDB

## Getting Started

### Prerequisites
- AWS Account with appropriate permissions
- Modern web browser with JavaScript enabled

### Installation
1. Clone the repository
2. Configure AWS credentials
3. Deploy the infrastructure using AWS CLI or CloudFormation
4. Access the web interface via the provided URL

## Usage

1. **Registration/Login**: Create an account or sign in
2. **Upload Files**: Select and upload bird media files
3. **View Results**: Browse automatically generated tags
4. **Search**: Query files using species names and counts
5. **Manage Tags**: Add or remove tags manually

## Team Members

- **Member A**: Authentication & Security (AWS Cognito, IAM)
- **Member B**: File & Model Processing (S3, Lambda, ML)
- **Member C**: Query & Notifications (API Gateway, SNS)
- **Member D**: User Interface & Documentation (Frontend, Reports)

## Project Structure

```
BirdTag/
├── src/
│   ├── js/           # JavaScript modules
│   ├── css/          # Stylesheets
│   ├── assets/       # Images and icons
│   └── pages/        # HTML pages
├── docs/             # Documentation and reports
├── architecture/     # AWS architecture diagrams
└── README.md
```

## License

This project is for educational purposes as part of FIT5225 course at Monash University.
