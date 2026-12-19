import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "short-videos-api",
		compatibilityDate: "2025-12-01",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "src/index.js",
		domains: ["sv.littlepony.tech"],
		workersDev: true,
		observability: {
			enabled: true,
		},
		env: {
			PROXY_ALLOWED_SUFFIXES: bindings.text("douyinvod.com,douyinpic.com,snssdk.com,amemv.com,weibo.com,sinaimg.cn,xhscdn.com,bilivideo.com,yximgs.com,kwimgs.com,ippzone.com,126.net,music.126.net,toutiaoimg.com,pstatp.com,byteimg.com,jianying.com,doubao.com,weibocdn.com,zjcdn.com,toutiaovod.com,izuiyou.com,szsttkj.com,hdslb.com"),
		},
	},
});
