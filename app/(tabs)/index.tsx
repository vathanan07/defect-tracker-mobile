// Add this at the very top of App.js
if (typeof window !== 'undefined') {
  // Load Leaflet CSS
  const leafletCss = document.createElement('link');
  leafletCss.rel = 'stylesheet';
  leafletCss.href = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.css';
  leafletCss.integrity = 'sha512-xodZBNTC5n17Xt2atTPuE1HxjVMSvLVW9ocqUKLsCC5CXdbqCmblAshOMAS6/keqq/sMZMZ19scR4PsZChSR7A==';
  leafletCss.crossOrigin = '';
  document.head.appendChild(leafletCss);
  
  // Load Leaflet JS
  const leafletJs = document.createElement('script');
  leafletJs.src = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.js';
  leafletJs.integrity = 'sha512-XQoYMqMTK8LvdxXYG3nZ448hOEQiglfqkJs1NOQV44cWnUrBc8PkAOcXy20w0vlaXaVUearIOBhiXZ5V3ynxwA==';
  leafletJs.crossOrigin = '';
  document.head.appendChild(leafletJs);
}

// Then your regular imports
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, Alert, ScrollView, Image } from 'react-native';
import * as Location from 'expo-location';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import MapView from '../../components/MapView';

// Firebase configuration (replace with your actual config)
const firebaseConfig = {
  apiKey: "AIzaSyDQn8rG33RYoL8vZkdb28zbNzB-vzglgRM",
  authDomain: "defect-tracker-app-d4b55.firebaseapp.com",
  projectId: "defect-tracker-app-d4b55",
  storageBucket: "defect-tracker-app-d4b55.firebasestorage.app",
  messagingSenderId: "259773938703",
  appId: "1:259773938703:web:1fa85015f72a927401f77a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Color scheme
const colors = {
  primary: '#2c6bed',      // Calm blue
  secondary: '#4ecdc4',    // Teal
  accent: '#ff6b6b',       // Coral
  background: '#f8f9fa',   // Light gray background
  surface: '#ffffff',      // White surfaces
  text: '#2d3436',         // Dark text
  textLight: '#636e72',    // Light text
  border: '#dfe6e9',       // Light border
  success: '#00b894',      // Green
  warning: '#fdcb6e',      // Yellow
  error: '#ff7675',        // Red
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [employeeCode, setEmployeeCode] = useState('');
  const [employee, setEmployee] = useState(null);
  const [projects, setProjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [showMap, setShowMap] = useState(false);
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  // Function to get current location
  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        setLocationLoading(false);
        return null;
      }

      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 10000
      });
      setLocationLoading(false);
      return location;
    } catch (error) {
      console.error('Error getting location:', error);
      setErrorMsg('Failed to get your location. Please try again.');
      setLocationLoading(false);
      return null;
    }
  };

  useEffect(() => {
    // Request location permission when app loads
    (async () => {
      if (isLoggedIn) {
        const currentLocation = await getCurrentLocation();
        if (currentLocation) {
          setLocation(currentLocation);
        }
      }
    })();
  }, [isLoggedIn]);

  const handleLogin = async () => {
    if (!employeeCode) {
      Alert.alert('Error', 'Please enter your code');
      return;
    }

    setIsLoading(true);
    
    try {
      // Query employees collection for the entered code
      const employeesRef = collection(db, 'employees');
      const q = query(employeesRef, where('codeSent', '==', employeeCode));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        Alert.alert('Error', 'Invalid code. Please try again.');
        setIsLoading(false);
        return;
      }

      // Get employee data
      const employeeDoc = querySnapshot.docs[0];
      const employeeData = employeeDoc.data();
      setEmployee({ id: employeeData.id, ...employeeData });

      // Get all project assignments for this employee
      const assignmentsRef = collection(db, 'assignments');
      const assignmentQuery = query(
        assignmentsRef, 
        where('employeeId', '==', employeeData.id)
      );
      const assignmentSnapshot = await getDocs(assignmentQuery);

      const assignmentsData = [];
      const projectsData = [];

      if (!assignmentSnapshot.empty) {
        // Process all assignments
        for (const assignmentDoc of assignmentSnapshot.docs) {
          const assignmentData = assignmentDoc.data();
          assignmentsData.push({ id: assignmentDoc.id, ...assignmentData });
          
          // Get project details for each assignment
          const projectsRef = collection(db, 'projects');
          const projectQuery = query(
            projectsRef,
            where('id', '==', assignmentData.projectId)
          );
          const projectSnapshot = await getDocs(projectQuery);
          
          if (!projectSnapshot.empty) {
            const projectDoc = projectSnapshot.docs[0];
            const projectData = projectDoc.data();
            projectsData.push({ 
              id: projectData.id, 
              ...projectData, 
              role: assignmentData.role,
              assignedAt: assignmentData.assignedAt 
            });
          }
        }
        
        setAssignments(assignmentsData);
        setProjects(projectsData);
      } else {
        console.log("No assignments found for employee:", employeeData.id);
        setAssignments([]);
        setProjects([]);
      }

      setIsLoggedIn(true);
      setIsLoading(false);
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Failed to login. Please try again.');
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setEmployee(null);
    setProjects([]);
    setAssignments([]);
    setEmployeeCode('');
    setShowMap(false);
    setLocation(null);
  };

  const toggleMap = async () => {
    if (!showMap) {
      // When showing map, get current location
      setLocationLoading(true);
      const currentLocation = await getCurrentLocation();
      if (currentLocation) {
        setLocation(currentLocation);
      }
    }
    setShowMap(!showMap);
  };

  // Format date function
  const formatDate = (timestamp) => {
    if (!timestamp || !timestamp.seconds) return 'N/A';
    return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <View style={styles.container}>
      {!isLoggedIn ? (
        <View style={styles.loginContainer}>
          <Image 
            source={{ uri: 'https://img.icons8.com/fluency/96/000000/identification-documents.png' }} 
            style={styles.logo}
          />
          <Text style={styles.title}>Defect App</Text>
          <Text style={styles.subtitle}>Employee Login</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Enter your code"
            value={employeeCode}
            onChangeText={setEmployeeCode}
            keyboardType="numeric"
            placeholderTextColor={colors.textLight}
          />
          
          <TouchableOpacity 
            style={[styles.loginButton, isLoading && styles.disabledButton]} 
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text style={styles.loginButtonText}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Text>
          </TouchableOpacity>

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
        </View>
      ) : (
        <View style={styles.dashboardContainer}>
          <View style={styles.header}>
            <Text style={styles.welcomeText}>
              Welcome, {employee?.name}!
            </Text>
            <TouchableOpacity onPress={toggleMap} style={styles.mapButton}>
              <Image 
                source={{ uri: showMap ? 'https://img.icons8.com/fluency/48/000000/list.png' : 'https://img.icons8.com/fluency/48/000000/map-pin.png' }} 
                style={styles.mapIcon}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>

          {showMap ? (
            <View style={styles.mapContainer}>
              {locationLoading ? (
                <View style={styles.mapPlaceholder}>
                  <Text style={styles.loadingText}>Getting your location...</Text>
                </View>
              ) : location ? (
                <MapView 
                  latitude={location.coords.latitude} 
                  longitude={location.coords.longitude} 
                />
              ) : (
                <View style={styles.mapPlaceholder}>
                  <Text style={styles.loadingText}>Location not available</Text>
                  <TouchableOpacity onPress={getCurrentLocation} style={styles.retryButton}>
                    <Text style={styles.retryButtonText}>Retry Location</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <ScrollView style={styles.projectInfo}>
              {/* Employee Information Card */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Image 
                    source={{ uri: 'https://img.icons8.com/fluency/48/000000/user.png' }} 
                    style={styles.cardIcon}
                  />
                  <Text style={styles.cardTitle}>Employee Information</Text>
                </View>
                
                <View style={styles.infoContainer}>
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>Employee ID:</Text>
                    <Text style={styles.value}>{employee?.id}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>Name:</Text>
                    <Text style={styles.value}>{employee?.name}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>Email:</Text>
                    <Text style={styles.value}>{employee?.email}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>Phone:</Text>
                    <Text style={styles.value}>{employee?.phone}</Text>
                  </View>
                </View>
              </View>

              {/* Projects Assignment Card */}
              {projects.length > 0 ? (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Image 
                      source={{ uri: 'https://img.icons8.com/fluency/48/000000/project.png' }} 
                      style={styles.cardIcon}
                    />
                    <Text style={styles.cardTitle}>Project Assignments ({projects.length})</Text>
                  </View>
                  
                  {projects.map((project, index) => (
                    <View key={project.id} style={styles.projectItem}>
                      <View style={styles.projectHeader}>
                        <Text style={styles.projectName}>{project.name}</Text>
                        <View style={styles.roleBadge}>
                          <Text style={styles.roleText}>{project.role}</Text>
                        </View>
                      </View>
                      
                      <View style={styles.infoContainer}>
                        <View style={styles.infoRow}>
                          <Text style={styles.label}>Project ID:</Text>
                          <Text style={styles.value}>{project.id}</Text>
                        </View>
                        
                        <View style={styles.infoRow}>
                          <Text style={styles.label}>Description:</Text>
                          <Text style={styles.value}>{project.description || 'No description available'}</Text>
                        </View>
                        
                        <View style={styles.infoRow}>
                          <Text style={styles.label}>Duration:</Text>
                          <Text style={styles.value}>{project.duration}</Text>
                        </View>
                        
                        <View style={styles.infoRow}>
                          <Text style={styles.label}>Created:</Text>
                          <Text style={styles.value}>{formatDate(project.createdAt)}</Text>
                        </View>
                        
                        <View style={styles.infoRow}>
                          <Text style={styles.label}>Assigned:</Text>
                          <Text style={styles.value}>{formatDate(project.assignedAt)}</Text>
                        </View>
                      </View>
                      
                      {index < projects.length - 1 && <View style={styles.projectDivider} />}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Image 
                      source={{ uri: 'https://img.icons8.com/fluency/48/000000/project.png' }} 
                      style={styles.cardIcon}
                    />
                    <Text style={styles.cardTitle}>Project Assignments</Text>
                  </View>
                  <Text style={styles.noProjectText}>
                    No project assignments found for your account.
                  </Text>
                </View>
              )}

              {/* Map Button */}
              <TouchableOpacity onPress={toggleMap} style={styles.viewMapButton}>
                <Image 
                  source={{ uri: 'https://img.icons8.com/fluency/48/000000/map-pin.png' }} 
                  style={styles.mapButtonIcon}
                />
                <Text style={styles.viewMapButtonText}>View My Location</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: colors.primary,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: 'white',
    marginBottom: 30,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 20,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loginButton: {
    width: '100%',
    height: 50,
    backgroundColor: colors.secondary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  disabledButton: {
    backgroundColor: '#9ce0db',
  },
  loginButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  errorText: {
    color: colors.error,
    marginTop: 15,
    fontSize: 14,
  },
  dashboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  welcomeText: {
    flex: 1,
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  mapButton: {
    marginHorizontal: 10,
    padding: 5,
  },
  mapIcon: {
    width: 30,
    height: 30,
    tintColor: 'white',
  },
  logoutButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  logoutButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 20,
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 16,
    color: colors.textLight,
    marginBottom: 15,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  projectInfo: {
    flex: 1,
    padding: 15,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 15,
  },
  cardIcon: {
    width: 28,
    height: 28,
    marginRight: 12,
    tintColor: colors.primary,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  infoContainer: {
    marginTop: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  label: {
    fontWeight: '600',
    color: colors.textLight,
    width: '30%',
    fontSize: 14,
  },
  value: {
    flex: 1,
    textAlign: 'right',
    color: colors.text,
    fontSize: 14,
    flexWrap: 'wrap',
  },
  projectItem: {
    marginBottom: 15,
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  projectName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    flex: 1,
  },
  roleBadge: {
    backgroundColor: '#e8f4fd',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginLeft: 10,
    borderWidth: 1,
    borderColor: '#b3e0ff',
  },
  roleText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  projectDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  noProjectText: {
    textAlign: 'center',
    color: colors.textLight,
    fontSize: 16,
    fontStyle: 'italic',
    marginVertical: 20,
  },
  viewMapButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  mapButtonIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
    tintColor: 'white',
  },
  viewMapButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});