import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { MediaPayload } from '../types/api';

const MAX_INLINE_BYTES = 8 * 1024 * 1024; // 8MB cap for responsive mobile upload

async function assetToPayload(asset: ImagePicker.ImagePickerAsset): Promise<MediaPayload> {
  const isVideo = asset.type === 'video';
  const filename =
    asset.fileName || (isVideo ? `cat_clip_${Date.now()}.mp4` : `cat_photo_${Date.now()}.jpg`);
  const mime = asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');

  let base64: string | null = asset.base64 ?? null;
  if (!base64 && asset.uri) {
    try {
      const info = await FileSystem.getInfoAsync(asset.uri);
      if (info.exists && (info.size ?? 0) <= MAX_INLINE_BYTES) {
        base64 = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }
    } catch {
      base64 = null;
    }
  }

  return {
    uri: asset.uri,
    filename,
    mime_type: mime,
    kind: isVideo ? '视频' : '照片',
    base64,
  };
}

export async function pickFromCamera(mediaType: 'photo' | 'video'): Promise<MediaPayload | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('需要相机权限', '请在 iPhone 设置中允许 CatCat 访问相机，就能直接拍小猫或配料表啦。');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: mediaType === 'video' ? ['videos'] : ['images'],
    quality: 0.7,
    videoMaxDuration: 30,
    base64: mediaType === 'photo',
  });
  if (result.canceled || !result.assets[0]) return null;
  return assetToPayload(result.assets[0]);
}

export async function pickFromLibrary(): Promise<MediaPayload | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('需要相册权限', '请在 iPhone 设置中允许 CatCat 访问相册，方便选取已拍好的小猫视频或照片。');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    quality: 0.7,
    videoMaxDuration: 30,
  });
  if (result.canceled || !result.assets[0]) return null;
  return assetToPayload(result.assets[0]);
}

export function promptPickMedia(onPicked: (media: MediaPayload) => void): void {
  Alert.alert('添加小猫照片或视频', '拍 10–30 秒小视频或配料表照片，管家手把手帮你看', [
    {
      text: '📷 现拍一张照片',
      onPress: async () => {
        const m = await pickFromCamera('photo');
        if (m) onPicked(m);
      },
    },
    {
      text: '🎬 现录短视频（≤30秒）',
      onPress: async () => {
        const m = await pickFromCamera('video');
        if (m) onPicked(m);
      },
    },
    {
      text: '🖼 从相册选图 / 视频',
      onPress: async () => {
        const m = await pickFromLibrary();
        if (m) onPicked(m);
      },
    },
    { text: '取消', style: 'cancel' },
  ]);
}
