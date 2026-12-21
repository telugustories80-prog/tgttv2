# tgttv2 — Story Platform (Next.js + AWS Amplify Gen 2 · $0 Basic Plan)

## 1. Run Locally
```powershell
npm run dev
```

## 2. Start AWS Amplify Sandbox (Auth + DynamoDB + S3)
```powershell
aws configure
npx ampx sandbox
```

## 3. Migrate Your Existing MySQL Stories
1. In StackCP **phpMyAdmin**, export the `stories` table as **JSON** into `migration-data/stories.json`.
2. Copy your existing `public/uploads/` folder into your Amplify S3 bucket under `uploads/` (or `public/uploads/`).
3. Run:
   ```powershell
   npm run migrate
   ```

## 4. Deploy to AWS Amplify ($0/mo Basic Plan)
1. Push `tgttv2` to a GitHub repository.
2. Open **AWS Amplify Console → Create new app → Host web app → GitHub**.
3. Select the **Basic ($0/mo)** plan (with overages off) and deploy—`amplify.yml` handles both backend and frontend automatically.
4. Connect your custom domain (`telugugaystories.in`) under **Hosting → Custom domains**.
