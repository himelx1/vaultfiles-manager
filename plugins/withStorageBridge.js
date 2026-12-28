const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const PACKAGE_NAME = 'com.vaultfiles.manager';
const PACKAGE_DIR = PACKAGE_NAME.replace(/\./g, '/');

const STORAGE_MODULE_KT = `package ${PACKAGE_NAME}

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.StatFs
import android.os.storage.StorageManager
import android.provider.Settings
import com.facebook.react.bridge.*
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

class StorageBridgeModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "StorageBridge"

    @ReactMethod
    fun hasAllFilesAccess(promise: Promise) {
        try {
            val granted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Environment.isExternalStorageManager()
            } else {
                true
            }
            promise.resolve(granted)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun openAllFilesAccessSettings(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val intent = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION).apply {
                    data = Uri.parse("package:" + reactContext.packageName)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
                promise.resolve(true)
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            try {
                val fallback = Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(fallback)
                promise.resolve(true)
            } catch (err: Exception) {
                promise.reject("SETTINGS_ERROR", err.message, err)
            }
        }
    }

    @ReactMethod
    fun getStorageVolumes(promise: Promise) {
        try {
            val result = Arguments.createArray()
            val addedPaths = mutableSetOf<String>()

            // 1. Primary internal shared storage
            val internalDir = Environment.getExternalStorageDirectory()
            if (internalDir != null && internalDir.exists()) {
                val path = internalDir.absolutePath
                addedPaths.add(path)
                result.pushMap(buildVolumeMap("internal", "Internal Storage", path, false))
            }

            // 2. Removable SD card / USB volumes
            val storageManager =
                reactContext.getSystemService(Context.STORAGE_SERVICE) as StorageManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                for (volume in storageManager.storageVolumes) {
                    if (volume.isRemovable) {
                        val volPath = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            volume.directory?.absolutePath
                        } else {
                            try {
                                val method = volume.javaClass.getMethod("getPath")
                                method.invoke(volume) as? String
                            } catch (e: Exception) {
                                null
                            }
                        }
                        if (volPath != null && !addedPaths.contains(volPath)) {
                            val dir = File(volPath)
                            if (dir.exists() && dir.canRead()) {
                                addedPaths.add(volPath)
                                val label = volume.getDescription(reactContext) ?: "SD Card"
                                result.pushMap(buildVolumeMap("external_" + addedPaths.size, label, volPath, true))
                            }
                        }
                    }
                }
            }

            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("VOLUMES_ERROR", e.message, e)
        }
    }

    private fun buildVolumeMap(id: String, name: String, path: String, isRemovable: Boolean): WritableMap {
        val map = Arguments.createMap()
        map.putString("id", id)
        map.putString("name", name)
        map.putString("path", path)
        map.putBoolean("isRemovable", isRemovable)
        try {
            val stat = StatFs(path)
            val total = stat.blockCountLong * stat.blockSizeLong
            val free = stat.availableBlocksLong * stat.blockSizeLong
            val used = (total - free).coerceAtLeast(0L)
            map.putDouble("totalBytes", total.toDouble())
            map.putDouble("freeBytes", free.toDouble())
            map.putDouble("usedBytes", used.toDouble())
        } catch (e: Exception) {
            map.putDouble("totalBytes", 0.0)
            map.putDouble("freeBytes", 0.0)
            map.putDouble("usedBytes", 0.0)
        }
        return map
    }

    @ReactMethod
    fun listDirectory(dirPath: String, showHidden: Boolean, promise: Promise) {
        try {
            val dir = File(dirPath)
            if (!dir.exists() || !dir.isDirectory) {
                promise.resolve(Arguments.createArray())
                return
            }
            val files = dir.listFiles() ?: emptyArray()
            val arr = Arguments.createArray()
            for (f in files) {
                if (!showHidden && f.name.startsWith(".")) continue
                val map = Arguments.createMap()
                map.putString("name", f.name)
                map.putString("path", f.absolutePath)
                map.putBoolean("isDirectory", f.isDirectory)
                map.putDouble("size", if (f.isDirectory) 0.0 else f.length().toDouble())
                map.putDouble("modifiedAt", f.lastModified().toDouble())
                map.putInt("childCount", if (f.isDirectory) (f.list()?.size ?: 0) else 0)
                arr.pushMap(map)
            }
            promise.resolve(arr)
        } catch (e: Exception) {
            promise.reject("LIST_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun createDirectory(dirPath: String, promise: Promise) {
        try {
            val dir = File(dirPath)
            if (dir.exists()) {
                promise.resolve(true)
                return
            }
            promise.resolve(dir.mkdirs())
        } catch (e: Exception) {
            promise.reject("MKDIR_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun renameItem(oldPath: String, newName: String, promise: Promise) {
        try {
            val src = File(oldPath)
            val dest = File(src.parentFile, newName)
            if (dest.exists()) {
                promise.reject("EXISTS", "An item with that name already exists.")
                return
            }
            val ok = src.renameTo(dest)
            if (ok) promise.resolve(dest.absolutePath)
            else promise.reject("RENAME_FAIL", "Could not rename item.")
        } catch (e: Exception) {
            promise.reject("RENAME_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun copyItem(srcPath: String, destDirPath: String, promise: Promise) {
        try {
            val src = File(srcPath)
            val destDir = File(destDirPath)
            if (!destDir.exists()) destDir.mkdirs()
            val target = resolveUniqueTarget(destDir, src.name)
            copyRecursive(src, target)
            promise.resolve(target.absolutePath)
        } catch (e: Exception) {
            promise.reject("COPY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun moveItem(srcPath: String, destDirPath: String, promise: Promise) {
        try {
            val src = File(srcPath)
            val destDir = File(destDirPath)
            if (!destDir.exists()) destDir.mkdirs()
            val target = resolveUniqueTarget(destDir, src.name)
            if (src.renameTo(target)) {
                promise.resolve(target.absolutePath)
                return
            }
            copyRecursive(src, target)
            deleteRecursive(src)
            promise.resolve(target.absolutePath)
        } catch (e: Exception) {
            promise.reject("MOVE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun deleteItem(targetPath: String, promise: Promise) {
        try {
            val target = File(targetPath)
            if (!target.exists()) {
                promise.resolve(true)
                return
            }
            promise.resolve(deleteRecursive(target))
        } catch (e: Exception) {
            promise.reject("DELETE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun scanCategories(rootPaths: ReadableArray, promise: Promise) {
        Thread {
            try {
                val videoExt = setOf("mp4", "mkv", "avi", "mov", "wmv", "flv", "webm", "3gp", "m4v")
                val imageExt = setOf("jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif", "svg")
                val audioExt = setOf("mp3", "wav", "aac", "flac", "ogg", "m4a", "wma", "opus")
                val docExt = setOf("pdf", "doc", "docx", "xls", "xlsx", "csv", "ppt", "pptx", "txt", "rtf", "md", "epub")
                val archiveExt = setOf("zip", "rar", "7z", "tar", "gz", "bz2")
                val apkExt = setOf("apk", "xapk", "apks")

                val videos = Arguments.createArray()
                val images = Arguments.createArray()
                val audios = Arguments.createArray()
                val docs = Arguments.createArray()
                val archives = Arguments.createArray()
                val apks = Arguments.createArray()

                var vSize = 0L; var iSize = 0L; var aSize = 0L
                var dSize = 0L; var zSize = 0L; var kSize = 0L

                fun walk(dir: File, depth: Int) {
                    if (depth > 8 || !dir.exists() || !dir.isDirectory) return
                    val name = dir.name
                    if (name == ".VaultTrash" || name == "Android" && depth == 1) return
                    val children = dir.listFiles() ?: return
                    for (f in children) {
                        if (f.name.startsWith(".")) continue
                        if (f.isDirectory) {
                            walk(f, depth + 1)
                        } else {
                            val ext = f.extension.lowercase()
                            val size = f.length()
                            val entry = {
                                Arguments.createMap().apply {
                                    putString("name", f.name)
                                    putString("path", f.absolutePath)
                                    putBoolean("isDirectory", false)
                                    putDouble("size", size.toDouble())
                                    putDouble("modifiedAt", f.lastModified().toDouble())
                                    putInt("childCount", 0)
                                }
                            }
                            when {
                                videoExt.contains(ext) -> { videos.pushMap(entry()); vSize += size }
                                imageExt.contains(ext) -> { images.pushMap(entry()); iSize += size }
                                audioExt.contains(ext) -> { audios.pushMap(entry()); aSize += size }
                                docExt.contains(ext) -> { docs.pushMap(entry()); dSize += size }
                                archiveExt.contains(ext) -> { archives.pushMap(entry()); zSize += size }
                                apkExt.contains(ext) -> { apks.pushMap(entry()); kSize += size }
                            }
                        }
                    }
                }

                for (i in 0 until rootPaths.size()) {
                    val rp = rootPaths.getString(i) ?: continue
                    walk(File(rp), 0)
                }

                val res = Arguments.createMap()
                res.putArray("videos", videos); res.putDouble("videosSize", vSize.toDouble())
                res.putArray("images", images); res.putDouble("imagesSize", iSize.toDouble())
                res.putArray("audios", audios); res.putDouble("audiosSize", aSize.toDouble())
                res.putArray("documents", docs); res.putDouble("documentsSize", dSize.toDouble())
                res.putArray("archives", archives); res.putDouble("archivesSize", zSize.toDouble())
                res.putArray("apks", apks); res.putDouble("apksSize", kSize.toDouble())
                promise.resolve(res)
            } catch (e: Exception) {
                promise.reject("SCAN_ERROR", e.message, e)
            }
        }.start()
    }

    private fun resolveUniqueTarget(destDir: File, originalName: String): File {
        var candidate = File(destDir, originalName)
        if (!candidate.exists()) return candidate
        val dot = originalName.lastIndexOf('.')
        val base = if (dot > 0) originalName.substring(0, dot) else originalName
        val ext = if (dot > 0) originalName.substring(dot) else ""
        var index = 1
        while (candidate.exists()) {
            candidate = File(destDir, "\$base (\$index)\$ext")
            index++
        }
        return candidate
    }

    private fun copyRecursive(src: File, dest: File) {
        if (src.isDirectory) {
            if (!dest.exists()) dest.mkdirs()
            val files = src.listFiles() ?: return
            for (child in files) {
                copyRecursive(child, File(dest, child.name))
            }
        } else {
            FileInputStream(src).use { input ->
                FileOutputStream(dest).use { output ->
                    val buf = ByteArray(16 * 1024)
                    var len: Int
                    while (input.read(buf).also { len = it } > 0) {
                        output.write(buf, 0, len)
                    }
                }
            }
        }
    }

    private fun deleteRecursive(target: File): Boolean {
        if (target.isDirectory) {
            val files = target.listFiles()
            if (files != null) {
                for (child in files) deleteRecursive(child)
            }
        }
        return target.delete()
    }
}
`;

const STORAGE_PACKAGE_KT = `package ${PACKAGE_NAME}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class StorageBridgePackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(StorageBridgeModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
`;

function withStoragePermissions(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults;
    if (!manifest.manifest['uses-permission']) {
      manifest.manifest['uses-permission'] = [];
    }
    const perms = [
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.MANAGE_EXTERNAL_STORAGE',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
    ];
    for (const perm of perms) {
      const exists = manifest.manifest['uses-permission'].some(
        (p) => p.$?.['android:name'] === perm
      );
      if (!exists) {
        manifest.manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }
    const app = manifest.manifest.application?.[0];
    if (app && app.$) {
      app.$['android:requestLegacyExternalStorage'] = 'true';
    }
    return mod;
  });
}

function withStorageKotlinFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const targetDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/java',
        PACKAGE_DIR
      );
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'StorageBridgeModule.kt'), STORAGE_MODULE_KT);
      fs.writeFileSync(path.join(targetDir, 'StorageBridgePackage.kt'), STORAGE_PACKAGE_KT);
      return mod;
    },
  ]);
}

function withStoragePackageRegistration(config) {
  return withMainApplication(config, (mod) => {
    let content = mod.modResults.contents;
    if (!content.includes('StorageBridgePackage()')) {
      content = content.replace(
        /PackageList\(this\)\.packages\.apply\s*\{/,
        `PackageList(this).packages.apply {\n              add(StorageBridgePackage())`
      );
      mod.modResults.contents = content;
    }
    return mod;
  });
}

module.exports = function withStorageBridge(config) {
  config = withStoragePermissions(config);
  config = withStorageKotlinFiles(config);
  config = withStoragePackageRegistration(config);
  return config;
};
