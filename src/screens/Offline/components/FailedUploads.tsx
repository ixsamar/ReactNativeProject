import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useOfflineStore, FormSubmission } from '../store/useOfflineStore';
import { SyncManager } from '../services/SyncManager';

interface FailedUploadsProps {
  onEditForm: (form: FormSubmission) => void;
}

export const FailedUploads: React.FC<FailedUploadsProps> = ({ onEditForm }) => {
  const queue = useOfflineStore((state) => state.queue);
  const deleteForm = useOfflineStore((state) => state.deleteForm);
  const isConnected = useOfflineStore((state) => state.isConnected);

  const failedForms = queue.filter((form) => form.status === 'Failed');
  const [expandedFormId, setExpandedFormId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const handleManualUpload = async (id: string) => {
    if (!isConnected) {
      Alert.alert('Offline', 'Cannot upload while offline. Connect to the internet first.');
      return;
    }

    setUploadingId(id);
    try {
      const targetForm = queue.find((form) => form.id === id);
      if (!targetForm) return;

      const success = await SyncManager.uploadFormWithRetries(targetForm);
      if (success) {
        Alert.alert('Success', 'Application submitted and uploaded successfully!');
      } else {
        const refreshed = useOfflineStore.getState().queue.find((form) => form.id === id);
        Alert.alert('Upload Failed', refreshed?.errorMessage || 'Upload failed. Please check your data.');
      }
    } catch (error: any) {
      Alert.alert('Upload Error', error?.message || 'An unexpected error occurred during manual upload.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete "${name}"? This will also remove any cached files.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteForm(id);
          },
        },
      ]
    );
  };

  const toggleExpand = (id: string) => {
    setExpandedFormId((prev) => (prev === id ? null : id));
  };

  const getAttachmentCount = (form: FormSubmission) => {
    const { images, videos, documents } = form.attachments;
    return images.length + videos.length + documents.length;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderFailedCard = ({ item }: { item: FormSubmission }) => {
    const isExpanded = expandedFormId === item.id;
    const attachmentCount = getAttachmentCount(item);

    return (
      <View style={styles.card}>
        {/* Main Header */}
        <TouchableOpacity
          onPress={() => toggleExpand(item.id)}
          activeOpacity={0.7}
          style={styles.cardHeader}
        >
          <View style={styles.headerInfo}>
            <View style={styles.badgeRow}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{item.category}</Text>
              </View>
              <Text style={styles.dateText}>{formatDate(item.submittedAt)}</Text>
            </View>
            <Text style={styles.titleText}>{item.name}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Icon name="attach" size={14} color="#8E8E93" />
                <Text style={styles.metaText}>{attachmentCount} files</Text>
              </View>
              <View style={[styles.metaItem, { marginLeft: 12 }]}>
                <Icon name="refresh-circle-outline" size={14} color="#FF9500" />
                <Text style={styles.metaText}>Retries: {item.retryCount}/3</Text>
              </View>
            </View>
          </View>
          <Icon
            name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={20}
            color="#8E8E93"
          />
        </TouchableOpacity>

        {/* Detailed Error Section (Expanded) */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            <Text style={styles.detailsHeader}>Form Fields</Text>
            <Text style={styles.detailsText}><Text style={styles.bold}>Applicant:</Text> {item.name}</Text>
            <Text style={styles.detailsText}><Text style={styles.bold}>Address:</Text> {item.address}</Text>
            <Text style={styles.detailsText}><Text style={styles.bold}>Price / Rent:</Text> {item.price}</Text>
            <Text style={styles.detailsText}><Text style={styles.bold}>Email:</Text> {item.email}</Text>
            <Text style={styles.detailsText}><Text style={styles.bold}>Phone:</Text> {item.phone}</Text>
            {item.notes ? (
              <Text style={styles.detailsText}><Text style={styles.bold}>Lease Notes:</Text> {item.notes}</Text>
            ) : null}
            <Text style={styles.detailsText}><Text style={styles.bold}>Description:</Text> {item.description}</Text>

            <View style={styles.errorContainer}>
              <View style={styles.errorHeader}>
                <Icon name="warning-outline" size={16} color="#FF3B30" />
                <Text style={styles.errorTitle}>Error Message</Text>
              </View>
              <Text style={styles.errorText}>{item.errorMessage || 'No specific error message was captured.'}</Text>
              
              {item.serverResponse ? (
                <>
                  <Text style={[styles.detailsHeader, { marginTop: 10, color: '#FF3B30' }]}>Server Response</Text>
                  <ScrollView style={styles.serverScroll} nestedScrollEnabled>
                    <Text style={styles.serverText}>{item.serverResponse}</Text>
                  </ScrollView>
                </>
              ) : null}
            </View>
          </View>
        )}

        {/* Action Buttons Row */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={() => handleManualUpload(item.id)}
            disabled={uploadingId !== null}
            style={[
              styles.actionBtn,
              styles.retryBtn,
              uploadingId === item.id && styles.uploadingBtn,
              uploadingId !== null && uploadingId !== item.id && { opacity: 0.5 },
            ]}
          >
            {uploadingId === item.id ? (
              <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 4 }} />
            ) : (
              <Icon name="cloud-upload-outline" size={16} color="#FFFFFF" />
            )}
            <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
              {uploadingId === item.id ? 'Uploading...' : 'Manual Upload'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onEditForm(item)}
            disabled={uploadingId !== null}
            style={[styles.actionBtn, styles.editBtn, uploadingId !== null && { opacity: 0.5 }]}
          >
            <Icon name="create-outline" size={16} color="#007AFF" />
            <Text style={[styles.actionBtnText, { color: '#007AFF' }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleDelete(item.id, item.name)}
            disabled={uploadingId !== null}
            style={[styles.actionBtn, styles.deleteBtn, uploadingId !== null && { opacity: 0.5 }]}
          >
            <Icon name="trash-outline" size={16} color="#FF3B30" />
            <Text style={[styles.actionBtnText, { color: '#FF3B30' }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {failedForms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="checkmark-circle-outline" size={80} color="#34C759" />
          <Text style={styles.emptyTitle}>All Clear!</Text>
          <Text style={styles.emptySubtitle}>No failed form uploads found. All queued forms are healthy or completed.</Text>
        </View>
      ) : (
        <FlatList
          data={failedForms}
          keyExtractor={(item) => item.id}
          renderItem={renderFailedCard}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  headerInfo: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryBadge: {
    backgroundColor: '#FF3B3020',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  categoryText: {
    color: '#FF3B30',
    fontSize: 11,
    fontWeight: 'bold',
  },
  dateText: {
    fontSize: 11,
    color: '#8E8E93',
    marginLeft: 8,
  },
  titleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#8E8E93',
    marginLeft: 3,
  },
  expandedContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F7',
    paddingTop: 12,
  },
  detailsHeader: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#5C5C5F',
    marginBottom: 6,
  },
  detailsText: {
    fontSize: 13,
    color: '#1C1C1E',
    marginBottom: 4,
  },
  bold: {
    fontWeight: '600',
    color: '#3A3A3C',
  },
  errorContainer: {
    backgroundColor: '#FF3B3010',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#FF3B3020',
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  errorTitle: {
    color: '#FF3B30',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 6,
  },
  errorText: {
    fontSize: 12.5,
    color: '#FF3B30',
    lineHeight: 18,
  },
  serverScroll: {
    maxHeight: 100,
    backgroundColor: '#00000008',
    borderRadius: 6,
    padding: 6,
    marginTop: 4,
  },
  serverText: {
    fontSize: 11,
    fontFamily: 'Courier',
    color: '#333333',
  },
  actionRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F2F2F7',
    backgroundColor: '#F9F9FB',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  retryBtn: {
    backgroundColor: '#007AFF',
  },
  retryBtnText: {
    color: '#FFFFFF',
  },
  uploadingBtn: {
    backgroundColor: '#34C759',
  },
  editBtn: {
    borderLeftWidth: 1,
    borderLeftColor: '#E5E5EA',
    borderRightWidth: 1,
    borderRightColor: '#E5E5EA',
  },
  deleteBtn: {},
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: 80,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
});
