<script>
import ModalWrapperChoice from "@/components/modals/ModalWrapperChoice";
import { APP_VERSION, UPDATE_RELEASES_URL, UpdateChecker } from "@/core/update-checker";

export default {
  name: "UpdateAvailableModal",
  components: {
    ModalWrapperChoice
  },
  computed: {
    modalProps() {
      return this.$viewModel.modal.current?.props || {};
    },
    currentVersion() {
      return this.modalProps.currentVersion || APP_VERSION;
    },
    latestVersion() {
      return this.modalProps.latestVersion || "";
    },
    downloadUrl() {
      return this.modalProps.downloadUrl || UPDATE_RELEASES_URL;
    },
    notes() {
      return this.modalProps.notes || "";
    }
  },
  methods: {
    openDownload() {
      UpdateChecker.openDownloadPage(this.downloadUrl);
    }
  }
};
</script>

<template>
  <ModalWrapperChoice
    @confirm="openDownload"
  >
    <template #header>
      发现新版本
    </template>
    <div class="c-modal-message__text c-update-modal__body">
      <div>当前版本：<b>v{{ currentVersion }}</b></div>
      <div>最新版本：<b class="c-update-modal__latest">v{{ latestVersion }}</b></div>
      <div
        v-if="notes"
        class="c-update-modal__notes"
      >
        {{ notes }}
      </div>
      <div class="c-update-modal__hint">
        点击下方“前往下载”将在浏览器中打开发布页面获取最新安装包。
      </div>
    </div>
    <template #cancel-text>
      稍后再说
    </template>
    <template #confirm-text>
      前往下载
    </template>
  </ModalWrapperChoice>
</template>

<style scoped>
.c-update-modal__body {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  line-height: 1.45;
  text-align: center;
}

.c-update-modal__latest {
  color: var(--color-good, #5ac467);
}

.c-update-modal__notes {
  margin-top: 0.25rem;
  padding: 0.5rem 0.65rem;
  max-height: 10rem;
  overflow-y: auto;
  text-align: left;
  white-space: pre-wrap;
  word-break: break-word;
  border: 1px solid rgba(128, 128, 128, 0.35);
  border-radius: 3px;
  font-size: 0.9em;
}

.c-update-modal__hint {
  margin-top: 0.2rem;
  opacity: 0.85;
  font-size: 0.9em;
}
</style>
