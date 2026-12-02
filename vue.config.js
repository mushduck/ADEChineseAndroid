/**
 * @type {import('@vue/cli-service').ProjectOptions}
 */

const DEV = process.env.VUE_APP_DEV === "true";
const STEAM = process.env.VUE_APP_STEAM === "true";

module.exports = {
  productionSourceMap: false,
  publicPath: "./",
  lintOnSave: false,
  parallel: false,
  outputDir: STEAM ? "../AppFiles" : "dist",
  css: {
    loaderOptions: {
      css: {
        url: {
          filter: url => !url.startsWith("../images/")
        }
      }
    }
  },
  chainWebpack: config => {
    if (config.plugins.has("copy")) {
      config.plugin("copy").tap(args => {
        if (args[0] && args[0].patterns && args[0].patterns[0]) {
          const ignore = args[0].patterns[0].globOptions.ignore || [];
          ignore.push(
            "**/normal achievements old.png",
            "**/icon.icns",
            "**/*.bak",
            "**/icon-old.png",
            "**/font_test.html",
            "**/credits-old.mp3",
            "**/*.cur",
            "**/fontawesome/webfonts/*.ttf"
          );
          args[0].patterns[0].globOptions.ignore = ignore;
        }
        return args;
      });
    }
  },
  configureWebpack: {
    devtool: DEV ? "eval-source-map" : false,
  }
};
