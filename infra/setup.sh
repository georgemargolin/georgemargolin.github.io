#!/bin/bash
# Creates the photo storage: S3 bucket, thumbnail Lambda, and George's bucket-only key.
# Safe to run again. Needs the aws and npm commands. Usage: AWS_PROFILE=... infra/setup.sh
set -euo pipefail
export AWS_PAGER="" AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
BUCKET=georgemargolin-photos
NAME=georgemargolin-thumbnails
EDITOR_USER=georgemargolin-photo-editor
KEY_FILE="${KEY_FILE:-$HOME/.aws/georgemargolin-photo-editor.json}"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
HERE=$(cd "$(dirname "$0")" && pwd)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

echo "Bucket"
aws s3api head-bucket --bucket $BUCKET 2>/dev/null >/dev/null || aws s3api create-bucket --bucket $BUCKET >/dev/null
# Photos are public to view, but only through the policy below: no ACLs and no public file listing.
aws s3api put-public-access-block --bucket $BUCKET --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
aws s3api put-bucket-policy --bucket $BUCKET --policy '{"Version":"2012-10-17","Statement":[{"Sid":"PublicViewPhotos","Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":["arn:aws:s3:::'$BUCKET'/photos/*","arn:aws:s3:::'$BUCKET'/thumbs/*"]}]}'
aws s3api put-bucket-cors --bucket $BUCKET --cors-configuration '{"CORSRules":[{"AllowedOrigins":["https://georgemargolin.github.io","http://localhost:4000"],"AllowedMethods":["GET","PUT","DELETE","HEAD"],"AllowedHeaders":["*"],"ExposeHeaders":["ETag"],"MaxAgeSeconds":3000}]}'

echo "Thumbnail function"
if ! aws iam get-role --role-name $NAME >/dev/null 2>&1; then
  aws iam create-role --role-name $NAME --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam wait role-exists --role-name $NAME; sleep 10
fi
aws iam put-role-policy --role-name $NAME --policy-name access --policy-document '{"Version":"2012-10-17","Statement":[
  {"Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::'$BUCKET'/photos/*"},
  {"Effect":"Allow","Action":["s3:PutObject","s3:DeleteObject"],"Resource":"arn:aws:s3:::'$BUCKET'/thumbs/*"},
  {"Effect":"Allow","Action":["logs:CreateLogStream","logs:PutLogEvents"],"Resource":"arn:aws:logs:us-east-1:'$ACCOUNT':log-group:/aws/lambda/'$NAME':*"}]}'
aws logs create-log-group --log-group-name /aws/lambda/$NAME 2>/dev/null || true
aws logs put-retention-policy --log-group-name /aws/lambda/$NAME --retention-in-days 30
cp "$HERE"/thumbnails/{index.mjs,package.json} "$TMP"
(cd "$TMP" && npm install --silent --no-audit --no-fund --os=linux --cpu=arm64 --libc=glibc && ls node_modules/@img/sharp-linux-arm64 >/dev/null && zip -qr fn.zip .)
if aws lambda get-function --function-name $NAME >/dev/null 2>&1; then
  aws lambda update-function-code --function-name $NAME --zip-file fileb://"$TMP"/fn.zip >/dev/null
else
  aws lambda create-function --function-name $NAME --runtime nodejs22.x --architectures arm64 --handler index.handler \
    --role arn:aws:iam::$ACCOUNT:role/$NAME --memory-size 1024 --timeout 60 --zip-file fileb://"$TMP"/fn.zip >/dev/null
fi
aws lambda wait function-active-v2 --function-name $NAME
aws lambda wait function-updated-v2 --function-name $NAME
aws lambda add-permission --function-name $NAME --statement-id s3 --action lambda:InvokeFunction --principal s3.amazonaws.com \
  --source-arn arn:aws:s3:::$BUCKET --source-account $ACCOUNT >/dev/null 2>&1 || true
aws s3api put-bucket-notification-configuration --bucket $BUCKET --notification-configuration '{"LambdaFunctionConfigurations":[{"LambdaFunctionArn":"arn:aws:lambda:us-east-1:'$ACCOUNT':function:'$NAME'","Events":["s3:ObjectCreated:*","s3:ObjectRemoved:*"],"Filter":{"Key":{"FilterRules":[{"Name":"prefix","Value":"photos/"}]}}}]}'

echo "George's key (this bucket's photos only)"
aws iam get-user --user-name $EDITOR_USER >/dev/null 2>&1 || aws iam create-user --user-name $EDITOR_USER >/dev/null
aws iam put-user-policy --user-name $EDITOR_USER --policy-name photos --policy-document '{"Version":"2012-10-17","Statement":[
  {"Effect":"Allow","Action":"s3:ListBucket","Resource":"arn:aws:s3:::'$BUCKET'","Condition":{"StringLike":{"s3:prefix":"photos/*"}}},
  {"Effect":"Allow","Action":["s3:GetObject","s3:PutObject","s3:DeleteObject"],"Resource":"arn:aws:s3:::'$BUCKET'/photos/*"}]}'
if [ "$(aws iam list-access-keys --user-name $EDITOR_USER --query 'length(AccessKeyMetadata)')" = 0 ]; then
  (umask 077; aws iam create-access-key --user-name $EDITOR_USER --query 'AccessKey.{AccessKeyId:AccessKeyId,SecretAccessKey:SecretAccessKey}' > "$KEY_FILE")
  echo "Secret saved to $KEY_FILE. Never commit it."
fi
echo "Access key ID for admin/config.yml: $(aws iam list-access-keys --user-name $EDITOR_USER --query 'AccessKeyMetadata[0].AccessKeyId' --output text)"
