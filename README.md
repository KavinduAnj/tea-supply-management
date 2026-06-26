# Tea Leaf Supply Monthly Bill Calculator 🍃

A beautiful, simple, and clean monthly bill calculator and tea supply management system. 

It is designed to run 100% client-side (serverless). It saves all data directly inside your web browser's **Local Storage** on your computer.

---

## ✨ Features
1. **Glassmorphic Leaf-Themed UI**: Modern aesthetics with responsive tabs.
2. **Sheet Worksheet Form**: Auto-calculates deductions, gross, transport, advances, and fertilizer adjustments.
3. **Interactive Invoice Modal**: Optimized printable layout using CSS `@media print` rules.
4. **Settings Default Rates**: Configurable default prices for Big Leaves, Small Leaves, and Transport.
5. **No Server Needed**: Works offline or hosted on any static platform.

---

## 💻 Running Locally on your PC
To run this application offline:
1. Double-click the **`index.html`** file in your file explorer.
2. It will open instantly in your default web browser (Chrome, Edge, Firefox, etc.).

> [!WARNING]
> **Data Security & Backups**: Since the database is stored in your browser's local storage:
> - Clearing your browser's cookies/cache could erase your data.
> - **We highly recommend** going to the **Settings** tab and clicking **Export Database File** to save a `.json` backup of your data on your PC regularly.
> - If you ever change browsers or need to restore your data, use the **Import Database File** button to upload your backup.

---

## 🌐 Hosting on GitHub Pages (Always Online)
Since the app is entirely static, it can be hosted on GitHub Pages for free.

### Setup Instructions:
1. Create a new repository on your GitHub account named **`tea-supply-management`** (keep it public and do not add a README, license, or gitignore file).
2. Open your terminal in this folder and link it to your remote repo:
   ```bash
   git remote add origin https://github.com/KavinduAnj/tea-supply-management.git
   git branch -M main
   git push -u origin main
   ```
3. Enable GitHub Pages:
   - Go to your repository settings on GitHub.
   - Click on the **Pages** tab on the left sidebar.
   - Under **Build and deployment**, select **Deploy from a branch**.
   - Under **Branch**, select **`main`** and **`/ (root)`**, then click **Save**.
4. Your application will be live at:
   `https://KavinduAnj.github.io/tea-supply-management/`
