# 华润赢 · 百科阅读站

[阅读百科目录](https://huarunwin.github.io/wiki/) · [首页](https://huarunwin.github.io/) · [版本回执](https://huarunwin.github.io/wiki/mirror-version.json)

本仓库按完整提交读取独立的数据分支 `codex/wiki-snapshot`。数据源由已确认的公开快照筛选，保留本站 HTML、必要的公开附件、站内导航路径索引和校验值。代码和公开数据使用两段独立历史。共享适配器在 [根站仓库](https://github.com/huarunwin/huarunwin.github.io) 维护，由 `project.json` 固定版本。图片沿用根站已校验的公开路径，保留原始规范链接。

只有本项目工作流可以更新 Pages。变更时核对每份输入，部署前复查分支，完成后复核线上首页、栏目、数据版本和代码版本。每三小时补查遗漏，线上已匹配时跳过发布。来源或回执异常先核对当前提交和最近一次成功运行，禁止回退共享数据或强推。

使用 Node.js 24 运行 `node --test test/*.test.mjs`。项目工作流还会在独立目录中安装适配器的锁定依赖、生成静态文件并检查线上回执。
