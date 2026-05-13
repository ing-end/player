const { shell } = require('electron')

class FileOpener {
  static async openInDefaultPlayer(filePath) {
    try {
      if (!filePath) {
        throw new Error('文件路径为空')
      }

      console.log(`[FileOpener] 正在打开: ${filePath}`)

      const errorCode = await shell.openPath(filePath)

      if (errorCode !== '') {
        throw new Error(`打开失败，错误码: ${errorCode}`)
      }

      console.log('[FileOpener] ✅ 成功打开')
      return { success: true }

    } catch (error) {
      console.error('[FileOpener] ❌ 错误:', error.message)
      return { success: false, error: error.message }
    }
  }

  static async checkPathAccessible(filePath) {
    try {
      const fs = require('fs').promises
      await fs.access(filePath, fs.constants.R_OK)
      return true
    } catch {
      return false
    }
  }
}

module.exports = FileOpener
