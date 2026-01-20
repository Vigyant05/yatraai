#!/bin/bash
PROJECT_ID=innoyatra
REGION=asia-south1
SERVICE_NAME=inno-yatraai-backend

# Build Docker image
gcloud builds submit --tag gcr.io/$PROJECT_ID/$SERVICE_NAME

# Deploy to Cloud Run
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --region $REGION \
  --allow-unauthenticated \
  --service-account inno-yatra-backend@$PROJECT_ID.iam.gserviceaccount.com
