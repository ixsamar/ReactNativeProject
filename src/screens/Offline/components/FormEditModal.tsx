import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import { useOfflineStore, FormSubmission, Attachment } from '../store/useOfflineStore';
import { StorageService } from '../services/StorageService';
import { SyncManager } from '../services/SyncManager';

interface FormEditModalProps {
  visible: boolean;
  form: FormSubmission | null;
  onClose: () => void;
}

const HOUSE_TYPES = ['Dublex House', 'Apartment', 'Independent House'];

export const FormEditModal: React.FC<FormEditModalProps> = ({ visible, form, onClose }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(HOUSE_TYPES[0]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');

  const [images, setImages] = useState<Attachment[]>([]);
  const [videos, setVideos] = useState<Attachment[]>([]);
  const [documents, setDocuments] = useState<Attachment[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const editForm = useOfflineStore((state) => state.editForm);
  const isConnected = useOfflineStore((state) => state.isConnected);

  // Initialize fields when form is provided
  useEffect(() => {
    if (form) {
      setName(form.name);
      setDescription(form.description);
      setCategory(form.category);
      setEmail(form.email);
      setPhone(form.phone);
      setAddress(form.address || '');
      setPrice(form.price || '');
      setNotes(form.notes || '');
      setImages(form.attachments.images);
      setVideos(form.attachments.videos);
      setDocuments(form.attachments.documents);
    }
  }, [form]);

  if (!form) return null;

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handlePickFile = async (groupType: 'image' | 'video' | 'document') => {
    try {
      let type: any = [];
      if (groupType === 'image') {
        type = [DocumentPicker.types.images];
      } else if (groupType === 'video') {
        type = [DocumentPicker.types.video];
      } else {
        type = [
          DocumentPicker.types.pdf,
          DocumentPicker.types.doc,
          DocumentPicker.types.docx,
          DocumentPicker.types.plainText,
        ];
      }

      const res = await DocumentPicker.pick({ type });
      const pickedFile = res[0];
      if (!pickedFile.uri) return;

      setIsSaving(true);
      const savedPath = await StorageService.saveAttachment(pickedFile.uri, pickedFile.name || `picked_${Date.now()}`);

      const attachment: Attachment = {
        id: `att_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: pickedFile.name || `file_${Date.now()}`,
        uri: savedPath,
        type: pickedFile.type || 'application/octet-stream',
        size: pickedFile.size || 0,
      };

      if (groupType === 'image') {
        setImages((prev) => [...prev, attachment]);
      } else if (groupType === 'video') {
        setVideos((prev) => [...prev, attachment]);
      } else {
        setDocuments((prev) => [...prev, attachment]);
      }
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        Alert.alert('Error', 'Failed to pick file: ' + (err as Error).message);
      }
    } finally {
      setIsSaving(false);
    }
  };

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

      const updatedFields = {
        name,
        description,
        category,
        email,
        phone,
        address,
        price,
        notes,
        attachments: { images, videos, documents },
      };

      // Update form data and place it back to Pending status
      await editForm(form.id, updatedFields);

      if (isConnected) {
        Alert.alert('Resubmitted', 'Changes saved! Form queued back for background upload.', [
          {
            text: 'OK',
            onPress: () => {
              onClose();
              SyncManager.processQueue();
            },
          },
        ]);
      } else {
        Alert.alert('Saved Changes', 'Form edited and set to pending. Will upload when connectivity is restored.', [
          { text: 'OK', onPress: onClose },
        ]);
      }
    } catch (error) {
      console.error('Update form error:', error);
      Alert.alert('Error', 'Failed to save changes: ' + (error as Error).message);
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
            size={18}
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
          <Icon name="trash-outline" size={16} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    ));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeContainer}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Edit House Application</Text>
          <TouchableOpacity onPress={handleSubmit} style={styles.saveBtn} disabled={isSaving}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
          {/* Fields */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Applicant Full Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Applicant name"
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
              placeholder="Enter house address"
              placeholderTextColor="#A0A0A0"
              multiline
              numberOfLines={2}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Email Address *</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="developer@test.com"
                placeholderTextColor="#A0A0A0"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Phone Number *</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone number"
                placeholderTextColor="#A0A0A0"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Rent / Price *</Text>
              <TextInput
                style={styles.input}
                value={price}
                onChangeText={setPrice}
                placeholder="e.g. Rs. 40,000 / mo"
                placeholderTextColor="#A0A0A0"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="Description"
                placeholderTextColor="#A0A0A0"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Lease Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Add lease notes"
              placeholderTextColor="#A0A0A0"
              multiline
              numberOfLines={3}
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 15 }]}>Manage Attachments</Text>

          {/* Group 1: Images */}
          <View style={styles.attachmentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionSubTitle}>Images ({images.length})</Text>
              <TouchableOpacity onPress={() => handlePickFile('image')} style={styles.pickerBtn}>
                <Icon name="image-outline" size={14} color="#007AFF" />
                <Text style={styles.pickerBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
            {images.length > 0 && <View style={styles.fileList}>{renderFileList(images, 'image')}</View>}
          </View>

          {/* Group 2: Videos */}
          <View style={styles.attachmentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionSubTitle}>Videos ({videos.length})</Text>
              <TouchableOpacity onPress={() => handlePickFile('video')} style={styles.pickerBtn}>
                <Icon name="videocam-outline" size={14} color="#007AFF" />
                <Text style={styles.pickerBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
            {videos.length > 0 && <View style={styles.fileList}>{renderFileList(videos, 'video')}</View>}
          </View>

          {/* Group 3: Documents */}
          <View style={styles.attachmentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionSubTitle}>Documents ({documents.length})</Text>
              <TouchableOpacity onPress={() => handlePickFile('document')} style={styles.pickerBtn}>
                <Icon name="document-text-outline" size={14} color="#007AFF" />
                <Text style={styles.pickerBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
            {documents.length > 0 && <View style={styles.fileList}>{renderFileList(documents, 'document')}</View>}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  closeBtn: {
    paddingVertical: 4,
  },
  closeBtnText: {
    fontSize: 16,
    color: '#FF3B30',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  saveBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingTop: 15,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 10,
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
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#1C1C1E',
  },
  textArea: {
    height: 60,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryBadge: {
    backgroundColor: '#F2F2F7',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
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
  attachmentSection: {
    backgroundColor: '#F9F9FB',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F2F2F7',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionSubTitle: {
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
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  pickerBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 3,
  },
  fileList: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingTop: 6,
  },
  fileCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 6,
    marginBottom: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  fileIconWrapper: {
    backgroundColor: '#E5F2FF',
    padding: 4,
    borderRadius: 4,
  },
  fileDetails: {
    flex: 1,
    marginLeft: 8,
  },
  fileName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1C1C1E',
  },
  fileSize: {
    fontSize: 10,
    color: '#8E8E93',
  },
  deleteButton: {
    padding: 4,
  },
});
