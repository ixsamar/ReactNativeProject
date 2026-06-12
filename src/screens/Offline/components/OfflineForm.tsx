import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import Icon from 'react-native-vector-icons/Ionicons';
import { useOfflineStore, Attachment } from '../store/useOfflineStore';
import { StorageService } from '../services/StorageService';
import { SyncManager } from '../services/SyncManager';

interface OfflineFormProps {
  onSuccess: () => void;
}

const HOUSE_TYPES = ['Dublex House', 'Apartment', 'Independent House'];

export const OfflineForm: React.FC<OfflineFormProps> = ({ onSuccess }) => {
  // House Application Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(HOUSE_TYPES[0]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');

  // Selected attachments grouped
  const [images, setImages] = useState<Attachment[]>([]);
  const [videos, setVideos] = useState<Attachment[]>([]);
  const [documents, setDocuments] = useState<Attachment[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  const isConnected = useOfflineStore((state) => state.isConnected);
  const addFormToQueue = useOfflineStore((state) => state.addFormToQueue);

  // Helper to format bytes to readable size
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Android Permissions request helper
  const requestAndroidPermissions = async (needMicrophone = false) => {
    if (Platform.OS !== 'android') return true;

    try {
      const permissionsToRequest = [PermissionsAndroid.PERMISSIONS.CAMERA];
      if (needMicrophone) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      }

      const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);

      const cameraGranted = granted[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED;
      const audioGranted = !needMicrophone || granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;

      if (!cameraGranted || !audioGranted) {
        Alert.alert(
          'Permission Denied',
          'Camera and Audio recording permissions are required to capture media. Please enable them in app settings.'
        );
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Android permissions request error:', err);
      return false;
    }
  };

  // Image actions selector
  const handleAddImage = () => {
    Alert.alert('Select Image Source', 'Choose how you want to add the image:', [
      {
        text: 'Take Photo (Camera)',
        onPress: () => capturePhoto(),
      },
      {
        text: 'Choose from Gallery',
        onPress: () => selectImageFromGallery(),
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  // Video actions selector
  const handleAddVideo = () => {
    Alert.alert('Select Video Source', 'Choose how you want to add the video:', [
      {
        text: 'Record Video (Camera)',
        onPress: () => captureVideo(),
      },
      {
        text: 'Choose from Gallery',
        onPress: () => selectVideoFromGallery(),
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  // Camera: Take Photo
  const capturePhoto = async () => {
    const hasPermission = await requestAndroidPermissions(false);
    if (!hasPermission) return;

    launchCamera(
      {
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: true,
      },
      async (response) => {
        if (response.didCancel) return;
        if (response.errorCode === 'permission') {
          Alert.alert('Permission Denied', 'Please allow camera permissions in system settings.');
          return;
        }
        if (response.assets && response.assets.length > 0) {
          await processImagePickerAsset(response.assets[0]);
        }
      }
    );
  };

  // Camera: Record Video
  const captureVideo = async () => {
    const hasPermission = await requestAndroidPermissions(true);
    if (!hasPermission) return;

    launchCamera(
      {
        mediaType: 'video',
        videoQuality: 'medium',
        durationLimit: 30, // 30s limit for size efficiency
        saveToPhotos: true,
      },
      async (response) => {
        if (response.didCancel) return;
        if (response.errorCode === 'permission') {
          Alert.alert('Permission Denied', 'Please allow camera and microphone permissions in system settings.');
          return;
        }
        if (response.assets && response.assets.length > 0) {
          await processVideoPickerAsset(response.assets[0]);
        }
      }
    );
  };

  // Gallery: Choose Image
  const selectImageFromGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 0, // 0 means multiple selection
      },
      async (response) => {
        if (response.didCancel) return;
        if (response.assets && response.assets.length > 0) {
          setIsSaving(true);
          const newAttachments: Attachment[] = [];
          try {
            for (const asset of response.assets) {
              if (!asset.uri) continue;
              const fileName = asset.fileName || `gallery_photo_${Date.now()}.jpg`;
              const savedPath = await StorageService.saveAttachment(asset.uri, fileName);

              const attachment: Attachment = {
                id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                name: fileName,
                uri: savedPath,
                type: asset.type || 'image/jpeg',
                size: asset.fileSize || 0,
              };
              newAttachments.push(attachment);
            }
            setImages((prev) => [...prev, ...newAttachments]);
          } catch (err) {
            console.error('Save gallery photos error:', err);
            Alert.alert('Error', 'Failed to save photos locally: ' + (err as Error).message);
          } finally {
            setIsSaving(false);
          }
        }
      }
    );
  };

  // Gallery: Choose Video
  const selectVideoFromGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'video',
        selectionLimit: 0, // 0 means multiple selection
      },
      async (response) => {
        if (response.didCancel) return;
        if (response.assets && response.assets.length > 0) {
          setIsSaving(true);
          const newAttachments: Attachment[] = [];
          try {
            for (const asset of response.assets) {
              if (!asset.uri) continue;
              const fileName = asset.fileName || `gallery_video_${Date.now()}.mp4`;
              const savedPath = await StorageService.saveAttachment(asset.uri, fileName);

              const attachment: Attachment = {
                id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                name: fileName,
                uri: savedPath,
                type: asset.type || 'video/mp4',
                size: asset.fileSize || 0,
              };
              newAttachments.push(attachment);
            }
            setVideos((prev) => [...prev, ...newAttachments]);
          } catch (err) {
            console.error('Save gallery videos error:', err);
            Alert.alert('Error', 'Failed to save videos locally: ' + (err as Error).message);
          } finally {
            setIsSaving(false);
          }
        }
      }
    );
  };

  // Helper to copy and save picked image asset
  const processImagePickerAsset = async (asset: any) => {
    if (!asset.uri) return;
    setIsSaving(true);
    try {
      const fileName = asset.fileName || `camera_photo_${Date.now()}.jpg`;
      const savedPath = await StorageService.saveAttachment(asset.uri, fileName);

      const attachment: Attachment = {
        id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: fileName,
        uri: savedPath,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
      };

      setImages((prev) => [...prev, attachment]);
    } catch (err) {
      console.error('Save camera photo error:', err);
      Alert.alert('Error', 'Failed to save photo locally: ' + (err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper to copy and save picked video asset
  const processVideoPickerAsset = async (asset: any) => {
    if (!asset.uri) return;
    setIsSaving(true);
    try {
      const fileName = asset.fileName || `camera_video_${Date.now()}.mp4`;
      const savedPath = await StorageService.saveAttachment(asset.uri, fileName);

      const attachment: Attachment = {
        id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: fileName,
        uri: savedPath,
        type: asset.type || 'video/mp4',
        size: asset.fileSize || 0,
      };

      setVideos((prev) => [...prev, attachment]);
    } catch (err) {
      console.error('Save camera video error:', err);
      Alert.alert('Error', 'Failed to save video locally: ' + (err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  // Select document picker handler
  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.pick({
        type: [
          DocumentPicker.types.pdf,
          DocumentPicker.types.doc,
          DocumentPicker.types.docx,
          DocumentPicker.types.plainText,
        ],
        allowMultiSelection: true, // Enable multiple document selections
      });

      setIsSaving(true);
      const newAttachments: Attachment[] = [];

      for (const pickedFile of res) {
        if (!pickedFile.uri) continue;
        const fileName = pickedFile.name || `doc_${Date.now()}`;
        const savedPath = await StorageService.saveAttachment(pickedFile.uri, fileName);

        const attachment: Attachment = {
          id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          name: fileName,
          uri: savedPath,
          type: pickedFile.type || 'application/octet-stream',
          size: pickedFile.size || 0,
        };
        newAttachments.push(attachment);
      }

      setDocuments((prev) => [...prev, ...newAttachments]);
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        console.error('Doc picker error:', err);
        Alert.alert('Error', 'Failed to pick files: ' + (err as Error).message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Remove file handler
  const handleRemoveFile = async (id: string, path: string, groupType: 'image' | 'video' | 'document') => {
    await StorageService.deleteFile(path);

    if (groupType === 'image') {
      setImages((prev) => prev.filter((item) => item.id !== id));
    } else if (groupType === 'video') {
      setVideos((prev) => prev.filter((item) => item.id !== id));
    } else {
      setDocuments((prev) => prev.filter((item) => item.id !== id));
    }
  };

  // Auto-fill Test Data for Developer
  const handleAutoFill = async () => {
    try {
      setIsSaving(true);

      const mockNames = ['Rahul Sharma', 'Anjali Gupta', 'Vikram Singh', 'Priya Reddy', 'Amit Patel', 'Sneha Rao'];
      const mockTypes = ['Dublex House', 'Flat', 'Apartment', 'Independent House'];
      const mockAddresses = [
        'Flat 304, Green Heights, Jubilee Hills, Hyderabad',
        'Villa 12, Palm Meadows, Whitefield, Bangalore',
        'Plot 88, Sector 15, Noida, Uttar Pradesh',
        'Building 4B, Skyview Towers, Bandra West, Mumbai',
        'House 22, Road No. 5, Anna Nagar, Chennai',
        'Penthouse C, Cloud Nine Residency, Gachibowli, Hyderabad'
      ];
      const mockPrices = [
        'Rs. 35,000 / month',
        'Rs. 65,000 / month',
        'Rs. 42,000 / month',
        'Rs. 80,000 / month',
        'Rs. 28,000 / month',
        'Rs. 1,20,000 / month'
      ];
      const mockDescriptions = [
        'Looking for premium independent duplex with immediate occupancy.',
        'Requesting long-term lease. Applicant is IT professional.',
        'Family of three looking for flat close to metro station.',
        'Company lease application for corporate executive housing.',
        'Urgent rental application. Flexible lease terms accepted.',
        'Relocating to city, need verified landlord and security clearances.'
      ];
      const mockNotes = [
        'Prefers semi-furnished property. Needs 2 car parkings.',
        'Pet-friendly house required. Lease period 24 months.',
        'Needs modular kitchen and power backup facilities.',
        'No broker inquiries please. Prefers direct landlord interaction.',
        'Requesting painting and maintenance check before move-in.',
        'Ready with security deposit. Move-in scheduled for next Monday.'
      ];

      const randomIndex = Math.floor(Math.random() * mockNames.length);
      const randomType = mockTypes[Math.floor(Math.random() * mockTypes.length)];

      const randName = mockNames[randomIndex];
      const randAddress = mockAddresses[randomIndex];
      const randPrice = mockPrices[randomIndex];
      const randDesc = mockDescriptions[randomIndex];
      const randNotes = mockNotes[randomIndex];
      const randEmail = `${randName.toLowerCase().replace(' ', '.')}@example.com`;
      const randPhone = `+91 6305${Math.floor(100000 + Math.random() * 900000)}`;

      setName(randName);
      setDescription(randDesc);
      setCategory(randomType);
      setEmail(randEmail);
      setPhone(randPhone);
      setAddress(randAddress);
      setPrice(randPrice);
      setNotes(randNotes);

      // Create a dummy document file on local disk to test upload
      const testFileName = `house_spec_${Date.now()}.txt`;
      const testFilePath = `${RNFS.TemporaryDirectoryPath}/${testFileName}`;
      await RNFS.writeFile(testFilePath, 'House Application Spec sheet mock data details', 'utf8');

      // Copy mock file to permanent folder
      const savedPath = await StorageService.saveAttachment(testFilePath, testFileName);

      const mockDoc: Attachment = {
        id: `att_mock_${Date.now()}`,
        name: testFileName,
        uri: savedPath,
        type: 'text/plain',
        size: 44,
      };

      setDocuments([mockDoc]);
    } catch (e) {
      console.error('Failed to auto-fill:', e);
    } finally {
      setIsSaving(false);
    }
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (!name.trim() || !description.trim() || !email.trim() || !phone.trim() || !address.trim() || !price.trim()) {
      Alert.alert('Validation Error', 'Please fill in all required text fields.');
      return;
    }

    setIsSaving(true);

    try {
      // Check device storage limit (90% full)
      const stats = await StorageService.getStorageStats();
      if (stats.totalBytes > 0) {
        const filledPercentage = ((stats.totalBytes - stats.freeBytes) / stats.totalBytes) * 100;
        if (filledPercentage >= 90) {
          setIsSaving(false);
          Alert.alert(
            'Storage Limit Reached',
            'You reached the limit to store in offline.'
          );
          return;
        }
      }

      const formFields = { name, description, category, email, phone, address, price, notes };
      const attachments = { images, videos, documents };

      // Save form locally and add to sync queue
      await addFormToQueue(formFields, attachments);

      // Reset form fields
      setName('');
      setDescription('');
      setCategory(HOUSE_TYPES[0]);
      setEmail('');
      setPhone('');
      setAddress('');
      setPrice('');
      setNotes('');
      setImages([]);
      setVideos([]);
      setDocuments([]);

      if (isConnected) {
        Alert.alert('Success', 'Application submitted! Upload has started in the background.', [
          { text: 'OK', onPress: () => onSuccess() },
        ]);
        // Trigger queue sync
        SyncManager.processQueue();
      } else {
        Alert.alert(
          'Saved Offline',
          'Device offline. House application details saved locally. Sync will execute automatically once connection is restored.',
          [{ text: 'View Queue', onPress: () => onSuccess() }]
        );
      }
    } catch (error) {
      console.error('Submit form error:', error);
      Alert.alert('Error', 'Failed to save application: ' + (error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const renderFileList = (files: Attachment[], groupType: 'image' | 'video' | 'document') => {
    return files.map((file) => (
      <View key={file.id} style={styles.fileCard}>
        <View style={styles.fileIconWrapper}>
          <Icon
            name={
              groupType === 'image'
                ? 'image-outline'
                : groupType === 'video'
                  ? 'videocam-outline'
                  : 'document-text-outline'
            }
            size={20}
            color="#007AFF"
          />
        </View>
        <View style={styles.fileDetails}>
          <Text style={styles.fileName} numberOfLines={1}>
            {file.name}
          </Text>
          <Text style={styles.fileSize}>{formatBytes(file.size)}</Text>
        </View>
        <TouchableOpacity
          onPress={() => handleRemoveFile(file.id, file.uri, groupType)}
          style={styles.deleteButton}
        >
          <Icon name="trash-outline" size={18} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    ));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>House Application Form</Text>
        <TouchableOpacity onPress={handleAutoFill} style={styles.autofillBtn}>
          <Icon name="color-wand-outline" size={14} color="#007AFF" />
          <Text style={styles.autofillBtnText}>Auto-Fill</Text>
        </TouchableOpacity>
      </View>

      {/* Form Fields */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Applicant Full Name *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Enter your name"
          placeholderTextColor="#A0A0A0"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>House Type *</Text>
        <View style={styles.categoryContainer}>
          {HOUSE_TYPES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.categoryBadge, category === cat && styles.categoryBadgeActive]}
            >
              <Text
                style={[
                  styles.categoryText,
                  category === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>House Address *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={address}
          onChangeText={setAddress}
          placeholder="Enter complete house address"
          placeholderTextColor="#A0A0A0"
          multiline
          numberOfLines={2}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 6305784457"
            placeholderTextColor="#A0A0A0"
            keyboardType="phone-pad"
          />
        </View>
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.label}>Email Address *</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="applicant@email.com"
            placeholderTextColor="#A0A0A0"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.label}>Monthly Rent / Price *</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            placeholder="e.g. Rs. 40,000 / mo"
            placeholderTextColor="#A0A0A0"
          />
        </View>
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.label}>Application Description *</Text>
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholder="Briefly state application reason"
            placeholderTextColor="#A0A0A0"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Additional Lease Notes</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Any other terms, duration preferences, etc."
          placeholderTextColor="#A0A0A0"
          multiline
          numberOfLines={3}
        />
      </View>

      {/* Attachment Section */}
      <Text style={[styles.sectionTitle, { marginTop: 15 }]}>Upload Property Verification Media</Text>

      {/* Images Group */}
      <View style={styles.attachmentGroup}>
        <View style={styles.attachmentHeader}>
          <Text style={styles.attachmentSubTitle}>Property Images ({images.length})</Text>
          <TouchableOpacity onPress={handleAddImage} style={styles.pickerBtn}>
            <Icon name="camera-outline" size={16} color="#007AFF" />
            <Text style={styles.pickerBtnText}>Add Photo</Text>
          </TouchableOpacity>
        </View>
        {images.length > 0 && <View style={styles.fileList}>{renderFileList(images, 'image')}</View>}
      </View>

      {/* Videos Group */}
      <View style={styles.attachmentGroup}>
        <View style={styles.attachmentHeader}>
          <Text style={styles.attachmentSubTitle}>Property Videos ({videos.length})</Text>
          <TouchableOpacity onPress={handleAddVideo} style={styles.pickerBtn}>
            <Icon name="videocam-outline" size={16} color="#007AFF" />
            <Text style={styles.pickerBtnText}>Add Video</Text>
          </TouchableOpacity>
        </View>
        {videos.length > 0 && <View style={styles.fileList}>{renderFileList(videos, 'video')}</View>}
      </View>

      {/* Documents Group */}
      <View style={styles.attachmentGroup}>
        <View style={styles.attachmentHeader}>
          <Text style={styles.attachmentSubTitle}>Lease Agreements Doc's ({documents.length})</Text>
          <TouchableOpacity onPress={handlePickDocument} style={styles.pickerBtn}>
            <Icon name="document-text-outline" size={16} color="#007AFF" />
            <Text style={styles.pickerBtnText}>Add PDF/DOC</Text>
          </TouchableOpacity>
        </View>
        {documents.length > 0 && <View style={styles.fileList}>{renderFileList(documents, 'document')}</View>}
      </View>

      {/* Action Button */}
      <TouchableOpacity
        style={[styles.submitButton, isSaving && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Icon name="cloud-upload-outline" size={20} color="#FFFFFF" style={styles.submitIcon} />
            <Text style={styles.submitButtonText}>
              {isConnected ? 'Submit' : 'Submit Offline'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  autofillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5F2FF',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  autofillBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 4,
  },
  inputGroup: {
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3A3A3C',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F2F2F7',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#1C1C1E',
  },
  textArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  categoryBadge: {
    backgroundColor: '#F2F2F7',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryBadgeActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  categoryText: {
    fontSize: 12,
    color: '#3A3A3C',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  attachmentGroup: {
    backgroundColor: '#F9F9FB',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#F2F2F7',
  },
  attachmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attachmentSubTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5C5C5F',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  pickerBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 4,
  },
  fileList: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingTop: 8,
  },
  fileCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  fileIconWrapper: {
    backgroundColor: '#E5F2FF',
    padding: 6,
    borderRadius: 6,
  },
  fileDetails: {
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  fileName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1C1C1E',
  },
  fileSize: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
  deleteButton: {
    padding: 6,
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    backgroundColor: '#B5D8FF',
  },
  submitIcon: {
    marginRight: 6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
