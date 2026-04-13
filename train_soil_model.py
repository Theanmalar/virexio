import os
from PIL import Image
import numpy as np
import pickle
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

# IMPORTANT INSTRUCTIONS FOR USER:
# 1. Ensure your images are in `c:\Users\ACER\Tharshini\Agri_smart\Soil-Dataset`
#    Structure: Soil-Dataset/ Black Soil/ img.jpg, Cinder Soil/img.jpg, etc.
# 2. Run this script via terminal: `python train_soil_model.py`
#    This will output `soil_model.pkl`. 

DATASET_DIR = "Soil-Dataset"
IMG_SIZE = (64, 64)

def main():
    if not os.path.exists(DATASET_DIR):
        print(f"Error: Dataset directory '{DATASET_DIR}' not found!")
        return

    images = []
    labels = []
    
    classes = sorted([d for d in os.listdir(DATASET_DIR) if os.path.isdir(os.path.join(DATASET_DIR, d))])
    print(f"Found {len(classes)} classes: {classes}")
    
    if len(classes) < 2:
        print("Error: Dataset must have at least two subdirectories (classes).")
        return

    print("Loading and converting images to arrays...")
    for idx, class_name in enumerate(classes):
        class_dir = os.path.join(DATASET_DIR, class_name)
        for img_name in os.listdir(class_dir):
            if img_name.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
                img_path = os.path.join(class_dir, img_name)
                try:
                    img = Image.open(img_path).convert('RGB')
                    img = img.resize(IMG_SIZE)
                    img_array = np.array(img).flatten() / 255.0
                    images.append(img_array)
                    labels.append(idx)
                except Exception as e:
                    pass

    if len(images) == 0:
        print("No valid images found in the dataset folder.")
        return

    X = np.array(images)
    y = np.array(labels)
    
    print("Splitting into Train (80%) and Test (20%)...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training Machine Learning Model (Random Forest Classifier)...")
    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X_train, y_train)
    
    print("Running predictions on validation set...")
    preds = clf.predict(X_test)
    acc = accuracy_score(y_test, preds)
    print(f"Validation Accuracy: {acc * 100:.2f}%")
    
    print("Saving 'soil_model.pkl'...")
    with open('soil_model.pkl', 'wb') as f:
        pickle.dump(clf, f)
    print("Success! AI application will now detect and use soil_model.pkl!")

if __name__ == "__main__":
    main()
