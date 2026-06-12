import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useOfflineStore, FormSubmission } from './store/useOfflineStore';
import { SyncManager } from './services/SyncManager';
import { OfflineForm } from './components/OfflineForm';
import { FailedUploads } from './components/FailedUploads';
import { FormEditModal } from './components/FormEditModal';
import { FormPreviewModal } from './components/FormPreviewModal';
import { RootStackParamList } from '../../routes/types';

type OfflineScreenRouteProp = RouteProp<RootStackParamList, 'Offline'>;

export const OfflineScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<OfflineScreenRouteProp>();

  // Destructure route parameter; fallback to 'new' if not provided
  const { initialTab } = route.params || { initialTab: 'new' };

  const [editVisible, setEditVisible] = useState(false);
  const [selectedForm, setSelectedForm] = useState<FormSubmission | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewForm, setPreviewForm] = useState<FormSubmission | null>(null);

  // Bind store state
  const {
    queue,
    isConnected,
    isSyncing,
    uploadProgress,
    loadQueueFromStorage,
    refreshStorageStats,
    deleteForm,
  } = useOfflineStore();

  const handleDeleteForm = (id: string, name: string) => {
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

  const formatFullDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderQueueCard = (form: FormSubmission) => {
    return (
      <View key={form.id} style={styles.queueCard}>
        <View style={styles.cardMainRow}>
          {/* Left Side: Info */}
          <View style={styles.cardInfoCol}>
            <Text style={styles.queueTitle} numberOfLines={1}>
              {form.name}
            </Text>
            <Text style={styles.cardSubText} numberOfLines={1}>
              {form.category} • {form.price}
            </Text>
            <Text style={styles.cardDateText}>
              Submitted: {formatFullDate(form.submittedAt)}
            </Text>
          </View>

          {/* Right Side: Status & Action Icons */}
          <View style={styles.cardActionsCol}>
            {/* Status Badge */}
            <View style={[styles.statusBadge, getStatusStyle(form.status), { marginBottom: 6 }]}>
              {getStatusIcon(form.status)}
              <Text style={styles.statusBadgeText}>{form.status}</Text>
            </View>

            {/* Action Icons Row */}
            <View style={styles.iconActionsRow}>
              <TouchableOpacity
                onPress={() => {
                  setPreviewForm(form);
                  setPreviewVisible(true);
                }}
                style={styles.iconBtn}
                accessibilityLabel="View details"
              >
                <Icon name="eye-outline" size={20} color="#007AFF" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleDeleteForm(form.id, form.name)}
                style={[styles.iconBtn, { marginLeft: 12 }]}
                accessibilityLabel="Delete application"
              >
                <Icon name="trash-outline" size={20} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Load storage data and start connection sync listener
  useEffect(() => {
    loadQueueFromStorage();
    SyncManager.initialize();

    const interval = setInterval(() => {
      refreshStorageStats();
    }, 10000);

    return () => {
      clearInterval(interval);
      SyncManager.destroy();
    };
  }, [loadQueueFromStorage, refreshStorageStats]);

  // Filter queues
  const pendingForms = queue.filter((f) => f.status === 'Pending' || f.status === 'Uploading');
  const failedForms = queue.filter((f) => f.status === 'Failed');
  const uploadedForms = queue.filter((f) => f.status === 'Uploaded');

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Uploaded':
        return <Icon name="checkmark-circle" size={20} color="#34C759" />;
      case 'Uploading':
        return <Icon name="sync-circle" size={20} color="#007AFF" />;
      case 'Failed':
        return <Icon name="close-circle" size={20} color="#FF3B30" />;
      default:
        return <Icon name="time" size={20} color="#8E8E93" />;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Uploaded':
        return styles.statusUploaded;
      case 'Uploading':
        return styles.statusUploading;
      case 'Failed':
        return styles.statusFailed;
      default:
        return styles.statusPending;
    }
  };

  // Get dynamic header title based on active tab parameter
  const getHeaderTitle = () => {
    switch (initialTab) {
      case 'new':
        return 'Upload House Applications';
      case 'queue':
        return 'Track Applications';
      case 'failed':
        return 'Failed Applications';
      default:
        return 'House Applications';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1C1C1E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
        <TouchableOpacity
          onPress={() => {
            loadQueueFromStorage();
            refreshStorageStats();
          }}
          style={styles.refreshButton}
        >
          <Icon name="refresh" size={20} color="#1C1C1E" />
        </TouchableOpacity>
      </View>

      {/* Network Connectivity Status Bar */}
      <View style={[styles.networkBar, isConnected ? styles.networkBarOnline : styles.networkBarOffline]}>
        <Icon
          name={isConnected ? 'wifi-outline' : 'warning-outline'}
          size={16}
          color="#FFFFFF"
          style={styles.networkBarIcon}
        />
        <Text style={styles.networkBarText}>
          {isConnected
            ? 'Device Online — Queue Sync Active'
            : 'Device Offline — Queue Paused (Saved to local cache)'}
        </Text>
      </View>

      {/* Real-time active queue progress tracker */}
      {isSyncing && uploadProgress ? (
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View style={styles.progressHeaderLeft}>
              <Icon name="cloud-upload" size={18} color="#007AFF" style={styles.pulseIcon} />
              <Text style={styles.progressTitle}>
                {uploadProgress.totalForms > 1
                  ? `Syncing Queue (${uploadProgress.currentFormIndex}/${uploadProgress.totalForms})...`
                  : 'Syncing Queue...'}
              </Text>
            </View>
            <Text style={styles.progressPercent}>{uploadProgress.overallProgress}% Complete</Text>
          </View>

          <Text style={styles.progressFileLabel} numberOfLines={1}>
            Uploading File: {uploadProgress.activeFileName} ({uploadProgress.fileProgress}%)
          </Text>

          <View style={[styles.progressBarBg, { marginVertical: 8 }]}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${uploadProgress.overallProgress}%`, backgroundColor: '#34C759' },
              ]}
            />
          </View>

          <View style={styles.progressSubInfo}>
            <Text style={styles.progressSubText}>App Progress: {uploadProgress.overallProgress}%</Text>
            <Text style={styles.progressSubText}>
              {uploadProgress.totalForms > 1
                ? `Application ${uploadProgress.currentFormIndex} of ${uploadProgress.totalForms}`
                : '1 Application'}
            </Text>
          </View>
        </View>
      ) : pendingForms.length > 0 ? (
        <View style={[styles.progressCard, !isConnected && styles.progressCardPaused]}>
          <View style={styles.progressHeader}>
            <View style={styles.progressHeaderLeft}>
              <Icon
                name={isConnected ? 'time-outline' : 'cloud-offline-outline'}
                size={18}
                color={isConnected ? '#007AFF' : '#FF9500'}
              />
              <Text style={[styles.progressTitle, { color: isConnected ? '#007AFF' : '#FF9500' }]}>
                {isConnected ? 'Sync Scheduled' : 'Sync Paused (Offline)'}
              </Text>
            </View>
            <Text style={[styles.progressPercent, { color: isConnected ? '#007AFF' : '#FF9500' }]}>
              {pendingForms.length} Form{pendingForms.length > 1 ? 's' : ''}
            </Text>
          </View>
          <View style={styles.progressSubInfo}>
            <Text style={styles.progressSubText} numberOfLines={1}>
              {isConnected
                ? 'Preparing to sync your application data...'
                : 'Saved to local cache. Will resume when online.'}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Full Screen Tab Contents */}
      <View style={styles.tabContent}>
        {initialTab === 'new' && (
          <OfflineForm onSuccess={() => navigation.navigate('Offline', { initialTab: 'queue' })} />
        )}

        {initialTab === 'queue' && (
          <ScrollView contentContainerStyle={styles.queueContainer}>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statCount}>{pendingForms.length}</Text>
                <Text style={styles.statLabel}>Pending/Uploading</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statCount, { color: '#34C759' }]}>{uploadedForms.length}</Text>
                <Text style={styles.statLabel}>Uploaded History</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statCount, { color: '#FF3B30' }]}>{failedForms.length}</Text>
                <Text style={styles.statLabel}>Failed</Text>
              </View>
            </View>

            <Text style={styles.sectionHeading}>Synchronization Queue (FIFO)</Text>

            {pendingForms.length === 0 ? (
              <View style={styles.emptyQueueCard}>
                <Icon name="checkmark-done-circle-outline" size={48} color="#34C759" />
                <Text style={styles.emptyQueueText}>Queue is Empty</Text>
                <Text style={styles.emptyQueueSub}>No applications are waiting to upload.</Text>
              </View>
            ) : (
              pendingForms.map((form) => renderQueueCard(form))
            )}

            {uploadedForms.length > 0 && (
              <>
                <Text style={[styles.sectionHeading, { marginTop: 20 }]}>Completed Submissions</Text>
                {uploadedForms.map((form) => renderQueueCard(form))}
              </>
            )}
          </ScrollView>
        )}

        {initialTab === 'failed' && (
          <FailedUploads
            onEditForm={(form) => {
              setSelectedForm(form);
              setEditVisible(true);
            }}
          />
        )}
      </View>

      {/* Edit modal */}
      <FormEditModal
        visible={editVisible}
        form={selectedForm}
        onClose={() => {
          setEditVisible(false);
          setSelectedForm(null);
        }}
      />

      {/* Preview modal */}
      <FormPreviewModal
        visible={previewVisible}
        form={previewForm}
        onClose={() => {
          setPreviewVisible(false);
          setPreviewForm(null);
        }}
      />
    </SafeAreaView>
  );
};

export default OfflineScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  backButton: {
    padding: 4,
  },
  refreshButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  networkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  networkBarOnline: {
    backgroundColor: '#34C759',
  },
  networkBarOffline: {
    backgroundColor: '#FF9500',
  },
  networkBarIcon: {
    marginRight: 6,
  },
  networkBarText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  progressCard: {
    backgroundColor: '#E5F2FF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#B5D8FF',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulseIcon: {
    marginRight: 6,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  progressFileLabel: {
    fontSize: 12,
    color: '#3A3A3C',
    marginTop: 6,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressSubInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressSubText: {
    fontSize: 11,
    color: '#5C5C5F',
  },
  tabContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  queueContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  statCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  statLabel: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 2,
    textAlign: 'center',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#3A3A3C',
    marginBottom: 10,
  },
  emptyQueueCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyQueueText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 10,
  },
  emptyQueueSub: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
  },
  queueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  queueCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  queueIndex: {
    backgroundColor: '#E5E5EA',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueIndexText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  queueInfo: {
    flex: 1,
    marginLeft: 10,
  },
  queueTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  queueCategory: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 3,
  },
  statusPending: {
    backgroundColor: '#E5E5EA',
  },
  statusUploading: {
    backgroundColor: '#E5F2FF',
  },
  statusUploaded: {
    backgroundColor: '#E5F9E5',
  },
  statusFailed: {
    backgroundColor: '#FFE5E5',
  },
  queueCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F7',
    paddingTop: 8,
  },
  footerDate: {
    fontSize: 11,
    color: '#8E8E93',
  },
  footerFiles: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '500',
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardInfoCol: {
    flex: 1,
    paddingRight: 12,
  },
  cardSubText: {
    fontSize: 13,
    color: '#5C5C5F',
    marginTop: 2.5,
    fontWeight: '500',
  },
  cardDateText: {
    fontSize: 11.5,
    color: '#8E8E93',
    marginTop: 3.5,
  },
  cardActionsCol: {
    alignItems: 'flex-end',
  },
  iconActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  iconBtn: {
    padding: 6,
  },
  progressCardPaused: {
    backgroundColor: '#FFF2E5',
    borderColor: '#FFD1A4',
  },
});