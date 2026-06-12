import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  Image,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { FormSubmission } from '../store/useOfflineStore';
import { StorageService } from '../services/StorageService';

interface FormPreviewModalProps {
  visible: boolean;
  form: FormSubmission | null;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

export const FormPreviewModal: React.FC<FormPreviewModalProps> = ({ visible, form, onClose }) => {
  if (!form) return null;

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderSectionHeader = (title: string, icon: string, color: string) => (
    <View style={styles.sectionHeader}>
      <Icon name={icon} size={18} color={color} style={styles.sectionIcon} />
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
    </View>
  );

  return (
    <Modal
      animationType="slide"
      transparent={false}
      visible={visible}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="close" size={24} color="#1C1C1E" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Application Preview
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Main Status Status Alert */}
          <View style={styles.statusBox}>
            <Icon name="checkmark-circle" size={24} color="#34C759" />
            <View style={styles.statusBoxContent}>
              <Text style={styles.statusTitle}>Submission Completed</Text>
              <Text style={styles.statusSubtitle}>
                Synced to server on {new Date(form.submittedAt).toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Form Core Info Section */}
          <View style={styles.detailsCard}>
            {renderSectionHeader('Applicant & Property Information', 'person-outline', '#007AFF')}
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Applicant Name</Text>
              <Text style={styles.fieldValue}>{form.name}</Text>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Phone Number</Text>
              <Text style={styles.fieldValue}>{form.phone}</Text>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <Text style={styles.fieldValue}>{form.email}</Text>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>House Type</Text>
              <Text style={styles.fieldValue}>{form.category}</Text>
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Proposed Price</Text>
              <Text style={[styles.fieldValue, styles.priceText]}>{form.price}</Text>
            </View>

            <View style={[styles.fieldRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.fieldLabel}>House Address</Text>
              <Text style={styles.fieldValue}>{form.address}</Text>
            </View>
          </View>

          {/* Form Description & Notes */}
          {form.description ? (
            <View style={styles.detailsCard}>
              {renderSectionHeader('Description & Walkthrough Notes', 'document-text-outline', '#5856D6')}
              <Text style={styles.descriptionText}>{form.description}</Text>
              {form.notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesTitle}>Additional Notes:</Text>
                  <Text style={styles.notesContent}>{form.notes}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Images Section */}
          {form.attachments.images.length > 0 && (
            <View style={styles.detailsCard}>
              {renderSectionHeader(
                `Photos (${form.attachments.images.length})`,
                'images-outline',
                '#34C759'
              )}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaRow}>
                {form.attachments.images.map((img) => (
                  <View key={img.id} style={styles.imageWrapper}>
                    <Image source={{ uri: StorageService.resolveLocalUri(img.uri) }} style={styles.imagePreview} />
                    <View style={styles.mediaLabelContainer}>
                      <Text style={styles.mediaLabelText} numberOfLines={1}>
                        {img.name}
                      </Text>
                      <Text style={styles.mediaSizeText}>{formatBytes(img.size)}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Videos Section */}
          {form.attachments.videos.length > 0 && (
            <View style={styles.detailsCard}>
              {renderSectionHeader(
                `Walkthrough Videos (${form.attachments.videos.length})`,
                'videocam-outline',
                '#FF9500'
              )}
              {form.attachments.videos.map((vid) => (
                <View key={vid.id} style={styles.fileRow}>
                  <View style={[styles.fileIconBox, { backgroundColor: '#FFEBD6' }]}>
                    <Icon name="play" size={20} color="#FF9500" />
                  </View>
                  <View style={styles.fileInfo}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {vid.name}
                    </Text>
                    <Text style={styles.fileSize}>{formatBytes(vid.size)} • MP4 Video</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Documents Section */}
          {form.attachments.documents.length > 0 && (
            <View style={styles.detailsCard}>
              {renderSectionHeader(
                `Uploaded Documents (${form.attachments.documents.length})`,
                'document-attach-outline',
                '#FF3B30'
              )}
              {form.attachments.documents.map((doc) => (
                <View key={doc.id} style={styles.fileRow}>
                  <View style={[styles.fileIconBox, { backgroundColor: '#FFE5E5' }]}>
                    <Icon name="document-text" size={20} color="#FF3B30" />
                  </View>
                  <View style={styles.fileInfo}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {doc.name}
                    </Text>
                    <Text style={styles.fileSize}>{formatBytes(doc.size)} • Document</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  headerSpacer: {
    width: 32,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5F9E5',
    borderColor: '#BBEFBB',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  statusBoxContent: {
    marginLeft: 12,
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E6B24',
  },
  statusSubtitle: {
    fontSize: 11,
    color: '#34C759',
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    paddingBottom: 8,
  },
  sectionIcon: {
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  fieldLabel: {
    fontSize: 13,
    color: '#8E8E93',
  },
  fieldValue: {
    fontSize: 13,
    color: '#1C1C1E',
    fontWeight: '500',
    textAlign: 'right',
    maxWidth: width * 0.55,
  },
  priceText: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  descriptionText: {
    fontSize: 13,
    color: '#3A3A3C',
    lineHeight: 18,
  },
  notesBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#5856D6',
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#5856D6',
    marginBottom: 2,
  },
  notesContent: {
    fontSize: 12,
    color: '#3A3A3C',
    fontStyle: 'italic',
  },
  mediaRow: {
    marginTop: 4,
    flexDirection: 'row',
  },
  imageWrapper: {
    marginRight: 12,
    width: 110,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  imagePreview: {
    width: 110,
    height: 90,
    backgroundColor: '#E5E5EA',
  },
  mediaLabelContainer: {
    padding: 6,
  },
  mediaLabelText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  mediaSizeText: {
    fontSize: 9,
    color: '#8E8E93',
    marginTop: 2,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  fileIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  fileSize: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 2,
  },
});
