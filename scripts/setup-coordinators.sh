#!/usr/bin/env bash
# Run in Google Cloud Shell after enabling Firebase Phone Authentication,
# allowing India SMS and authorizing mallikshaadi.com for this project.
set -eu
read -rsp "Owner mobile number including +91: " owner
echo
read -rp "Firebase web app apiKey: " webkey
if ! [[ "$owner" =~ ^\+91[0-9]{10}$ && "$webkey" =~ ^AIza[A-Za-z0-9_-]{35}$ ]]; then
  echo "Check the Indian mobile number and Firebase web API key."
  exit 1
fi
gcloud run services update weddingplanner --project=amit-personal-509807 --region=europe-west1 \
  --update-env-vars="PLANNER_OWNER_PHONE=$owner,FIREBASE_WEB_API_KEY=$webkey"
