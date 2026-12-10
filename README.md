<p align="center">
 <img src="https://img.shields.io/badge/Pig-6.2.1-success.svg" alt="Build Status">
 <img src="https://img.shields.io/badge/Spring%20Cloud-2026.0.0-blue.svg" alt="Coverage Status">
 <img src="https://img.shields.io/badge/Spring%20Boot-4.2.0-blue.svg" alt="Downloads">
 <img src="https://img.shields.io/badge/Vue-3.5.45-blue.svg" alt="Downloads">
 <img src="https://img.shields.io/github/license/pig-mesh/pig"/>
 <img src="https://gitcode.com/pig-mesh/pig/star/badge.svg"/>
</p>

## 概述

**pig-ui** 是一个为 PIGCLOUD 微服务开发平台开发的前端项目。它利用了现代 Web 技术，包括 Vue.js 3、Element Plus 和 Vite，提供了一个健壮且高效的开发环境。

## 核心依赖

| 依赖 | 版本 |
| --- | --- |
| Vue | 3.5.45 |
| Element Plus | 2.13.7 |
| Vite | 8.1.6 |
| TypeScript | 4.9.5 |
| Tailwind CSS | 3.4.19 |

## 快速开始

### 先决条件

- **Node.js**: 版本 22.12.0 或更高。
- **npm**: 版本 7.0.0 或更高。

### 后端部署模式

默认连接单体 `pig-boot`，业务请求使用 `/api/admin/` 前缀。连接微服务网关时，在构建前设置 `VITE_IS_MICRO=true`，例如运行 `VITE_IS_MICRO=true pnpm build:docker`。

### WAF 部署

使用 ModSecurity 与 OWASP CRS 4 的站点，可把 [业务接口方法规则](docker/waf/pig-rest-methods.conf) 加载到该站点的 CRS 初始化规则之后、911 方法检查之前。规则按业务路径允许原生 PUT 或 DELETE。WAF 继续检查请求体，后端继续校验登录状态和操作权限。若修改了 `/api` 部署前缀，请同步调整规则中的路径。

### 使用文档

PIG 提供了详尽的部署文档 👉 [docs.pig4cloud.com/open](https://docs.pig4cloud.com/open)，涵盖开发环境配置、服务端启动、前端运行等关键步骤。

重要的事情说三遍：

- 🔥 [ 配套文档 docs.pig4cloud.com/open](https://docs.pig4cloud.com/open)
- 🔥 [ 配套文档 docs.pig4cloud.com/open](https://docs.pig4cloud.com/open)
- 🔥 [ 配套文档 docs.pig4cloud.com/open](https://docs.pig4cloud.com/open)


## 浏览器支持

- 现代浏览器的最后两个版本。
- 不支持 IE 11 及更低版本。

## 贡献
欢迎贡献！在开始之前，请阅读[贡献指南](https://www.yuque.com/pig4cloud/pig/lceu0v)。

## 许可证
本项目采用 Apache-2.0 许可证。

## 问题和反馈
如果遇到任何问题，请在 [PIGCLOUD 问题追踪](https://gitee.com/log4j/pig/issues)上报告。
