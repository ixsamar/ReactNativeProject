import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar, ScrollView, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useOfflineStore } from '../Offline/store/useOfflineStore';
import { SyncManager } from '../Offline/services/SyncManager';

const Home = () => {
  const navigation = useNavigation<any>();

  // Load and subscribe to queue changes for live metrics
  const {
    queue,
    isConnected,
    isSyncing,
    uploadProgress,
    loadQueueFromStorage,
    isOfflineSimulated,
    toggleSimulateOffline,
  } = useOfflineStore();

  useEffect(() => {
    loadQueueFromStorage();
    SyncManager.initialize();

    return () => {
      SyncManager.destroy();
    };
  }, [loadQueueFromStorage]);

  const pendingCount = queue.filter((f) => f.status === 'Pending' || f.status === 'Uploading').length;
  const failedCount = queue.filter((f) => f.status === 'Failed').length;

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isSyncing && uploadProgress) {
      Animated.timing(progressAnim, {
        toValue: uploadProgress.overallProgress,
        duration: 350,
        useNativeDriver: false,
      }).start();
    } else {
      progressAnim.setValue(0);
    }
  }, [uploadProgress, isSyncing, progressAnim]);

  const navigateToOfflineTab = (tab: 'new' | 'queue' | 'failed') => {
    navigation.navigate('Offline', { initialTab: tab });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Welcome Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Property Inspector</Text>
            <Text style={styles.subtitle}>House Application Submission Portal</Text>
          </View>
          <View style={[styles.connPill, isConnected ? styles.connPillOnline : styles.connPillOffline]}>
            <View style={[styles.connDot, isConnected ? styles.connDotOnline : styles.connDotOffline]} />
            <Text style={[styles.connText, isConnected ? styles.connTextOnline : styles.connTextOffline]}>
              {isConnected ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        {/* Real-time active queue progress tracker */}
        {isSyncing && uploadProgress ? (
          <TouchableOpacity
            style={styles.syncCard}
            activeOpacity={0.9}
            onPress={() => navigateToOfflineTab('queue')}
          >
            <View style={styles.syncHeader}>
              <View style={styles.syncTitleRow}>
                <Icon name="cloud-upload" size={18} color="#007AFF" style={styles.pulseIcon} />
                <Text style={styles.syncTitle}>
                  {uploadProgress.totalForms > 1
                    ? `Uploading Submissions (${uploadProgress.currentFormIndex}/${uploadProgress.totalForms})...`
                    : 'Uploading Submissions...'}
                </Text>
              </View>
              <Text style={styles.syncPercent}>{uploadProgress.overallProgress}%</Text>
            </View>

            {/* Smooth animated overall progress bar */}
            <View style={styles.syncProgressBarBg}>
              <Animated.View
                style={[
                  styles.syncProgressBarFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 100],
                      outputRange: ['0%', '100%'],
                    }),
                    backgroundColor: '#34C759',
                  },
                ]}
              />
            </View>

            <View style={styles.syncSubInfo}>
              <Text style={styles.syncDetailText} numberOfLines={1}>
                Uploading: {uploadProgress.activeFileName} ({uploadProgress.fileProgress}%)
              </Text>
              <Text style={styles.syncProgressText}>
                {uploadProgress.totalForms > 1
                  ? `App ${uploadProgress.currentFormIndex} of ${uploadProgress.totalForms}`
                  : '1 Application'}
              </Text>
            </View>
          </TouchableOpacity>
        ) : pendingCount > 0 ? (
          <TouchableOpacity
            style={[styles.syncCard, styles.syncCardPaused]}
            activeOpacity={0.9}
            onPress={() => navigateToOfflineTab('queue')}
          >
            <View style={styles.syncHeader}>
              <View style={styles.syncTitleRow}>
                <Icon
                  name={isConnected ? "time-outline" : "cloud-offline-outline"}
                  size={18}
                  color={isConnected ? "#007AFF" : "#FF9500"}
                />
                <Text style={[styles.syncTitle, { color: isConnected ? '#007AFF' : '#FF9500' }]}>
                  {isConnected ? 'Sync Scheduled' : 'Sync Paused (Offline)'}
                </Text>
              </View>
              <Text style={[styles.syncPercent, { color: isConnected ? '#007AFF' : '#FF9500' }]}>
                {pendingCount} Form{pendingCount > 1 ? 's' : ''}
              </Text>
            </View>

            <View style={styles.syncSubInfo}>
              <Text style={styles.syncDetailText} numberOfLines={1}>
                {isConnected
                  ? 'Preparing to sync your application data...'
                  : 'Saved to local cache. Will resume when online.'}
              </Text>
              <Text style={styles.syncProgressText}>
                Pending: {pendingCount}
              </Text>
            </View>
          </TouchableOpacity>
        ) : null}



        {/* Network Simulation Controller Card */}
        <View style={styles.simRowCard}>
          <View style={styles.simTitleRow}>
            <Icon
              name={isOfflineSimulated ? "cloud-offline-outline" : "wifi-outline"}
              size={16}
              color={isOfflineSimulated ? "#FF3B30" : "#34C759"}
            />
            <Text style={[styles.simTitle, { color: isOfflineSimulated ? "#FF3B30" : "#34C759" }]}>
              {isOfflineSimulated ? 'Internet OFF' : 'Internet ON'}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.simSwitch,
              isOfflineSimulated ? styles.simSwitchRed : styles.simSwitchGreen,
            ]}
            onPress={toggleSimulateOffline}
            activeOpacity={0.8}
          >
            <View style={[styles.simSwitchKnob, isOfflineSimulated ? styles.simSwitchKnobLeft : styles.simSwitchKnobRight]} />
          </TouchableOpacity>
        </View>

        {/* Section Heading */}
        <Text style={styles.sectionHeading}>Offline Workflows</Text>

        {/* Action Link 1: New Application */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigateToOfflineTab('new')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconWrapper, { backgroundColor: '#E5F2FF' }]}>
            <Icon name="add-circle" size={24} color="#007AFF" />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Upload House Application</Text>
            <Text style={styles.cardDescription}>
              Fill applicant details, capture property photos/videos, and save forms locally for upload.
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, styles.badgeReady]}>
              <Text style={styles.badgeTextReady}>Start</Text>
            </View>
            <Icon name="chevron-forward" size={18} color="#C7C7CC" />
          </View>
        </TouchableOpacity>

        {/* Action Link 2: Sync Activities */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigateToOfflineTab('queue')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconWrapper, { backgroundColor: '#E5F9E5' }]}>
            <Icon name="sync" size={24} color="#34C759" />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Track Applications</Text>
            <Text style={styles.cardDescription}>
              See activities, track progress, review pending forms, and preview completed (done) forms.
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, pendingCount > 0 ? styles.badgePendingActive : styles.badgeEmpty]}>
              <Text style={pendingCount > 0 ? styles.badgeTextPendingActive : styles.badgeTextEmpty}>
                {pendingCount} Pending
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color="#C7C7CC" />
          </View>
        </TouchableOpacity>

        {/* Action Link 3: Failed Uploads */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigateToOfflineTab('failed')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconWrapper, { backgroundColor: '#FFE5E5' }]}>
            <Icon name="alert-circle" size={24} color="#FF3B30" />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Track Failed Application</Text>
            <Text style={styles.cardDescription}>
              Inspect connection errors and perform instant manual uploads for failed submissions.
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, failedCount > 0 ? styles.badgeFailedActive : styles.badgeEmpty]}>
              <Text style={failedCount > 0 ? styles.badgeTextFailedActive : styles.badgeTextEmpty}>
                {failedCount} Failed
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color="#C7C7CC" />
          </View>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  bannerOnline: {
    backgroundColor: '#34C759',
  },
  bannerOffline: {
    backgroundColor: '#FF9500',
  },
  bannerIcon: {
    marginRight: 6,
  },
  bannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  connPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 4,
  },
  connPillOnline: {
    backgroundColor: '#E5F9E5',
  },
  connPillOffline: {
    backgroundColor: '#FFE5E5',
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  connDotOnline: {
    backgroundColor: '#34C759',
  },
  connDotOffline: {
    backgroundColor: '#FF3B30',
  },
  connText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  connTextOnline: {
    color: '#34C759',
  },
  connTextOffline: {
    color: '#FF3B30',
  },
  syncCard: {
    backgroundColor: '#E5F2FF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#B5D8FF',
  },
  syncCardPaused: {
    backgroundColor: '#FFF2E5',
    borderColor: '#FFD1A4',
  },
  syncHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  syncTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulseIcon: {
    marginRight: 6,
  },
  syncTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  syncPercent: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  syncProgressBarBg: {
    height: 8,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  syncProgressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  syncSubInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  syncDetailText: {
    fontSize: 11,
    color: '#3A3A3C',
    flex: 1,
    marginRight: 8,
  },
  syncProgressText: {
    fontSize: 11,
    color: '#5C5C5F',
    fontWeight: '600',
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1C1C1E',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
  },
  storageCard: {
    backgroundColor: '#F2F2F7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  storageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storageTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginLeft: 6,
  },
  simRowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9F9FC',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  simTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  simTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  simSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  simSwitchGreen: {
    backgroundColor: '#34C759',
  },
  simSwitchRed: {
    backgroundColor: '#FF3B30',
  },
  simSwitchKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  simSwitchKnobLeft: {
    alignSelf: 'flex-start',
  },
  simSwitchKnobRight: {
    alignSelf: 'flex-end',
  },
  storageUsedText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  storageMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  storageLabel: {
    fontSize: 11,
    color: '#8E8E93',
  },
  storageValue: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '600',
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  actionCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  cardDescription: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
    lineHeight: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginRight: 6,
  },
  badgeReady: {
    backgroundColor: '#E5F2FF',
  },
  badgeTextReady: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  badgeEmpty: {
    backgroundColor: '#F2F2F7',
  },
  badgeTextEmpty: {
    fontSize: 11,
    color: '#8E8E93',
  },
  badgePendingActive: {
    backgroundColor: '#E5F9E5',
  },
  badgeTextPendingActive: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#34C759',
  },
  badgeFailedActive: {
    backgroundColor: '#FFE5E5',
  },
  badgeTextFailedActive: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
});