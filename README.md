# 《巨婴国》阅读网站

纯静态页面，可部署到 GitHub Pages。阅读进度及设置保存在当前浏览器的 `localStorage`；它不会跨设备同步，也不需要登录。

## 本地预览

在本目录运行：

```powershell
python -m http.server 8000
```

然后打开 `http://localhost:8000/`。直接双击 `index.html` 无法加载 `book.json`。

## 重新生成正文数据

```powershell
python tools/build_book.py "原文.txt"
```

## GitHub Pages

将本目录文件放入仓库根目录。在仓库的 **Settings → Pages → Build and deployment** 中选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`。保存后等待 Pages 给出网址。

公开部署前，请确认你拥有公开发布正文的权利。GitHub Pages 仓库和网站的正文文件可被访问者下载。
