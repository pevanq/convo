import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

const StartConvoButton = ({ title, onPress, disabled }) => {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20, // Adjust this value to change the horizontal padding
    marginVertical: 10,
    width: 150, // Set a fixed width for the button
    alignSelf: 'center', // Center the button horizontally
  },
  buttonDisabled: {
    backgroundColor: '#A9A9A9',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    
  },
});

export default StartConvoButton;