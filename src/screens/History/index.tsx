import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

interface ApplicationItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  email: string;
  phone: string;
  address: string;
  price: string;
  notes: string;
  attachments: Record<string, string>; // Maps fileID -> Cloudinary URL
  submittedAt: string;
}

const getApiBaseUrl = () => {
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};

export const HistoryScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  const fetchApplications = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/api/applications`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Server returned status code ${response.status}`);
      }

      const resJson = await response.json();
      if (resJson.success) {
        setApplications(resJson.data || []);
      } else {
        throw new Error(resJson.message || 'Failed to fetch applications');
      }
    } catch (err: any) {
      console.error('Error fetching applications:', err);
      setError(err?.message || 'Unable to connect to the backend server. Please verify the server is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateString;
    }
  };

  const renderAttachmentThumbnails = (attachments: Record<string, string>) => {
    const attachmentPairs = Object.entries(attachments || {});
    if (attachmentPairs.length === 0) return null;

    // Filter to only display images as visual thumbnails
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const imageAttachments = attachmentPairs.filter(([_, url]) => {
      const lowercaseUrl = url.toLowerCase();
      // Check if URL is an image
      return imageExtensions.some(ext => lowercaseUrl.includes(ext) || lowercaseUrl.includes('/image/upload/'));
    });

    const docAttachmentsCount = attachmentPairs.length - imageAttachments.length;

    return (
      <View style={styles.attachmentsContainer}>
        {imageAttachments.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbnailScroll}>
            {imageAttachments.map(([id, url]) => (
              <View key={id} style={styles.thumbnailWrapper}>
                <Image source={{ uri: url }} style={styles.thumbnailImage} />
                <View style={styles.thumbnailBadge}>
                  <Icon name="image" size={10} color="#FFFFFF" />
                </View>
              </View>
            ))}
          </ScrollView>
        )}
        {docAttachmentsCount > 0 && (
          <View style={styles.docBadgeRow}>
            <Icon name="document-text-outline" size={14} color="#8E8E93" />
            <Text style={styles.docBadgeText}>
              {docAttachmentsCount} Document{docAttachmentsCount > 1 ? 's' : ''} uploaded to Cloudinary
            </Text>
          </View>
        )}
      </View>
    );
  };

  const handleDeleteApplication = (id: string, name: string) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete the application for "${name}" from MongoDB?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${getApiBaseUrl()}/api/applications/${id}`, {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                },
              });

              if (!response.ok) {
                throw new Error(`Failed to delete submission. Status: ${response.status}`);
              }

              const resJson = await response.json();
              if (resJson.success) {
                // Refresh list
                fetchApplications(true);
              } else {
                throw new Error(resJson.message || 'Server failed to delete.');
              }
            } catch (err: any) {
              console.error('Delete error:', err);
              Alert.alert('Error', err?.message || 'Failed to delete submission. Is the backend running?');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: ApplicationItem }) => {
    return (
      <View style={styles.card}>
        {/* Main Details */}
        <View style={styles.cardHeader}>
          <View style={styles.titleCol}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDate}>{formatDate(item.submittedAt)}</Text>
          </View>
          <View style={styles.headerRightCol}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category || 'Uncategorized'}</Text>
            </View>
            <TouchableOpacity
              onPress={() => handleDeleteApplication(item._id, item.title)}
              style={styles.deleteBtn}
              accessibilityLabel="Delete application from MongoDB"
            >
              <Icon name="trash-outline" size={18} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Description / Summary */}
        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        {/* Divider */}
        <View style={styles.divider} />

        {/* Sub Details Grid */}
        <View style={styles.grid}>
          <View style={styles.gridItem}>
            <Icon name="cash-outline" size={14} color="#8E8E93" />
            <Text style={styles.gridText} numberOfLines={1}>{item.price || 'N/A'}</Text>
          </View>
          <View style={styles.gridItem}>
            <Icon name="location-outline" size={14} color="#8E8E93" />
            <Text style={styles.gridText} numberOfLines={1}>{item.address || 'N/A'}</Text>
          </View>
        </View>

        <View style={[styles.grid, { marginTop: 4 }]}>
          <View style={styles.gridItem}>
            <Icon name="mail-outline" size={14} color="#8E8E93" />
            <Text style={styles.gridText} numberOfLines={1}>{item.email || 'N/A'}</Text>
          </View>
          <View style={styles.gridItem}>
            <Icon name="call-outline" size={14} color="#8E8E93" />
            <Text style={styles.gridText} numberOfLines={1}>{item.phone || 'N/A'}</Text>
          </View>
        </View>

        {/* Extra Notes */}
        {item.notes ? (
          <View style={styles.notesBox}>
            <Text style={styles.notesText} numberOfLines={2}>
              <Text style={{ fontWeight: '600' }}>Note: </Text>
              {item.notes}
            </Text>
          </View>
        ) : null}

        {/* Media Attachments thumbnails */}
        {renderAttachmentThumbnails(item.attachments)}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Uploaded History</Text>
        <TouchableOpacity onPress={() => fetchApplications(true)} style={styles.headerRefresh}>
          <Icon name="sync-outline" size={20} color="#1C1C1E" />
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading MongoDB entries...</Text>
        </View>
      ) : error ? (
        <View style={[styles.centered, { paddingHorizontal: 30 }]}>
          <Icon name="cloud-offline" size={56} color="#FF3B30" />
          <Text style={styles.errorTitle}>Connection Error</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchApplications()}>
            <Text style={styles.retryText}>Retry Connecting</Text>
          </TouchableOpacity>
        </View>
      ) : applications.length === 0 ? (
        <View style={styles.centered}>
          <Icon name="cloud-done-outline" size={56} color="#34C759" />
          <Text style={styles.emptyTitle}>No Uploaded Forms</Text>
          <Text style={styles.emptyText}>Successful submissions from MongoDB Atlas show up here.</Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => fetchApplications()}>
            <Text style={styles.refreshBtnText}>Check Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={applications}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchApplications(true)} colors={['#007AFF']} tintColor="#007AFF" />
          }
        />
      )}
    </SafeAreaView>
  );
};

export default HistoryScreen;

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
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  headerRefresh: {
    padding: 6,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  refreshBtn: {
    marginTop: 16,
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginTop: 16,
  },
  errorText: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#FF3B30',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteBtn: {
    padding: 6,
    marginLeft: 10,
  },
  titleCol: {
    flex: 1,
    paddingRight: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  cardDate: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
  categoryBadge: {
    backgroundColor: '#E5F2FF',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  cardDesc: {
    fontSize: 13,
    color: '#5C5C5F',
    marginTop: 8,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: '#F2F2F7',
    marginVertical: 10,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridText: {
    fontSize: 12,
    color: '#3A3A3C',
    marginLeft: 6,
  },
  notesBox: {
    backgroundColor: '#F8F9FA',
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  notesText: {
    fontSize: 11.5,
    color: '#5C5C5F',
    lineHeight: 15,
  },
  attachmentsContainer: {
    marginTop: 12,
  },
  thumbnailScroll: {
    flexDirection: 'row',
  },
  thumbnailWrapper: {
    position: 'relative',
    marginRight: 10,
  },
  thumbnailImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#E5E5EA',
  },
  thumbnailBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 4,
    padding: 2,
  },
  docBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    padding: 6,
    borderRadius: 6,
    marginTop: 6,
  },
  docBadgeText: {
    fontSize: 11,
    color: '#5C5C5F',
    marginLeft: 6,
  },
});
