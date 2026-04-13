document.addEventListener('DOMContentLoaded', () => {
    
    // --- Navigation Tabs ---
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');
        });
    });


    // --- Image Upload Handlers ---
    function setupImageUpload(inputId, previewId, btnPredictId, placeholderSelector) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(previewId);
        const btn = document.getElementById(btnPredictId);
        const placeholder = input.nextElementSibling.querySelector(placeholderSelector);

        input.addEventListener('change', function() {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.src = e.target.result;
                    preview.style.display = 'block';
                    placeholder.style.display = 'none';
                    btn.disabled = false;
                }
                reader.readAsDataURL(file);
            } else {
                resetUploadArea(inputId, previewId, btnPredictId, placeholderSelector);
            }
        });
    }

    function resetUploadArea(inputId, previewId, btnPredictId, placeholderSelector) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(previewId);
        const btn = document.getElementById(btnPredictId);
        const placeholder = input.nextElementSibling.querySelector(placeholderSelector);
        
        input.value = '';
        preview.src = '';
        preview.style.display = 'none';
        placeholder.style.display = 'flex';
        btn.disabled = true;
    }

    setupImageUpload('soil-image', 'soil-preview', 'btn-predict-crop', '.upload-placeholder');
    setupImageUpload('leaf-image', 'leaf-preview', 'btn-predict-disease', '.upload-placeholder');


    // --- API Interactions ---
    
    // Crop Recommendation
    const btnPredictCrop = document.getElementById('btn-predict-crop');
    const btnResetCrop = document.getElementById('btn-reset-crop');
    
    btnPredictCrop.addEventListener('click', () => {
        const fileInput = document.getElementById('soil-image');
        if (!fileInput.files[0]) return;

        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('lang', document.getElementById('language-toggle').value);

        // UI State
        btnPredictCrop.disabled = true;
        document.getElementById('crop-loading').classList.remove('hidden');
        document.getElementById('crop-results').classList.add('hidden');

        fetch('/api/recommend_crop', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            document.getElementById('crop-loading').classList.add('hidden');
            document.getElementById('crop-results').classList.remove('hidden');
            
            window.currentCropData = data.translations;
            window.renderCropUI = function(lang) {
                if(!window.currentCropData || !window.currentCropData[lang]) return;
                const loc = window.currentCropData[lang];
                document.getElementById('res-soil-type').textContent = loc.type;
                
                const list = document.getElementById('res-crops-list');
                list.innerHTML = '';
                loc.crops.forEach(crop => {
                    const li = document.createElement('li');
                    li.textContent = crop;
                    list.appendChild(li);
                });
                
                document.getElementById('res-harvesting-proc').textContent = loc.harvesting;
            };
            window.renderCropUI(document.getElementById('language-toggle').value);
            
            // Set confidence
            setTimeout(() => {
                document.getElementById('crop-confidence-bar').style.width = `${data.confidence}%`;
                document.getElementById('crop-confidence-text').textContent = `${data.confidence}%`;
            }, 100);

            btnPredictCrop.classList.add('hidden');
            btnResetCrop.classList.remove('hidden');
        })
        .catch(err => {
            console.error(err);
            alert("Error analyzing soil image.");
            document.getElementById('crop-loading').classList.add('hidden');
            btnPredictCrop.disabled = false;
        });
    });

    btnResetCrop.addEventListener('click', () => {
        resetUploadArea('soil-image', 'soil-preview', 'btn-predict-crop', '.upload-placeholder');
        document.getElementById('crop-results').classList.add('hidden');
        btnResetCrop.classList.add('hidden');
        btnPredictCrop.classList.remove('hidden');
        document.getElementById('crop-confidence-bar').style.width = '0%';
    });


    // Disease Detection
    const btnPredictDisease = document.getElementById('btn-predict-disease');
    const btnResetDisease = document.getElementById('btn-reset-disease');

    btnPredictDisease.addEventListener('click', () => {
        const fileInput = document.getElementById('leaf-image');
        if (!fileInput.files[0]) return;

        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('lang', document.getElementById('language-toggle').value);

        // UI State
        btnPredictDisease.disabled = true;
        document.getElementById('disease-loading').classList.remove('hidden');
        document.getElementById('disease-results').classList.add('hidden');

        fetch('/api/predict_disease', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(data.error);
                document.getElementById('disease-loading').classList.add('hidden');
                btnPredictDisease.disabled = false;
                resetUploadArea('leaf-image', 'leaf-preview', 'btn-predict-disease', '.upload-placeholder');
                return;
            }

            document.getElementById('disease-loading').classList.add('hidden');
            document.getElementById('disease-results').classList.remove('hidden');
            
            window.currentDiseaseData = data.translations;
            window.renderDiseaseUI = function(lang) {
                if(!window.currentDiseaseData || !window.currentDiseaseData[lang]) return;
                const loc = window.currentDiseaseData[lang];
                
                const diseaseEl = document.getElementById('res-disease-name');
                diseaseEl.textContent = loc.name;
                if (loc.name.toLowerCase().includes('healthy') || loc.name.includes('ஆரோக்கியமான')) {
                    diseaseEl.className = 'result-highlight';
                    diseaseEl.style.color = 'var(--primary-color)';
                } else {
                    diseaseEl.className = 'alert-text';
                    diseaseEl.style.color = '';
                }

                const remediesList = document.getElementById('res-remedies-list');
                if (remediesList && loc.remedies) {
                    remediesList.innerHTML = '';
                    if (Array.isArray(loc.remedies)) {
                        loc.remedies.forEach(remedy => {
                            const li = document.createElement('li');
                            li.textContent = remedy;
                            remediesList.appendChild(li);
                        });
                    } else {
                        remediesList.innerHTML = `<li>${loc.remedies}</li>`;
                    }
                }

                const certList = document.getElementById('res-fertilizers-list');
                if (certList && loc.natural_fertilizers) {
                    certList.innerHTML = '';
                    if (Array.isArray(loc.natural_fertilizers)) {
                        loc.natural_fertilizers.forEach((fert, index) => {
                            const fertDiv = document.createElement('div');
                            fertDiv.className = 'fertilizer-item';
                            
                            const title = document.createElement('h5');
                            title.className = 'fertilizer-title';
                            title.textContent = `${index + 1}. ${fert.name}:`;
                            
                            const prepLabel = document.createElement('span');
                            prepLabel.className = 'prep-label';
                            prepLabel.textContent = lang === 'ta' ? 'தயாரிப்பு முறை:' : 'Preparation:';
                            
                            const prepUl = document.createElement('ul');
                            prepUl.className = 'prep-list';
                            if (Array.isArray(fert.preparation)) {
                                fert.preparation.forEach(step => {
                                    const stepLi = document.createElement('li');
                                    stepLi.textContent = step;
                                    prepUl.appendChild(stepLi);
                                });
                            }
                            
                            fertDiv.appendChild(title);
                            fertDiv.appendChild(prepLabel);
                            fertDiv.appendChild(prepUl);
                            certList.appendChild(fertDiv);
                        });
                    } else {
                         certList.innerHTML = `<p>${loc.natural_fertilizers}</p>`;
                    }
                }
            };
            window.renderDiseaseUI(document.getElementById('language-toggle').value);
            
            // Set confidence
            setTimeout(() => {
                document.getElementById('disease-confidence-bar').style.width = `${data.confidence}%`;
                document.getElementById('disease-confidence-text').textContent = `${data.confidence}%`;
            }, 100);

            btnPredictDisease.classList.add('hidden');
            btnResetDisease.classList.remove('hidden');
        })
        .catch(err => {
            console.error(err);
            alert("Error analyzing leaf image.");
            document.getElementById('disease-loading').classList.add('hidden');
            btnPredictDisease.disabled = false;
        });
    });

    btnResetDisease.addEventListener('click', () => {
        resetUploadArea('leaf-image', 'leaf-preview', 'btn-predict-disease', '.upload-placeholder');
        document.getElementById('disease-results').classList.add('hidden');
        btnResetDisease.classList.add('hidden');
        btnPredictDisease.classList.remove('hidden');
        document.getElementById('disease-confidence-bar').style.width = '0%';
    });


    // --- Language Translation (English & Tamil) ---
    const i18n = {
        en: {
            brand: "AgriSmart",
            nav_home: "Home",
            nav_crop: "Crop Recommendation",
            nav_disease: "Disease Detection",
            logout: "Logout",
            welcome_title: "Welcome to AgriSmart",
            welcome_desc: "Your intelligent farming assistant. Predict soil types to find the best crops and instantly detect plant diseases using the power of AI.",
            btn_try_crop: "Try Crop Recommendation",
            btn_try_disease: "Scan a Leaf",
            crop_heading: "Soil Analysis & Crop Recommendation",
            crop_desc: "Upload a picture of your soil to receive AI-powered crop recommendations tailored to your land.",
            upload_soil_text: "Click or drag soil image here",
            btn_analyze_soil: "Analyze Soil",
            btn_reset: "Reset",
            analyzing: "Analyzing...",
            res_soil_type: "Soil Type Detected",
            confidence: "AI Confidence:",
            res_suitable_crops: "Suitable Crops",
            res_harvesting: "Harvesting Procedure",
            disease_heading: "Plant Disease Detection",
            disease_desc: "Upload an image of a plant leaf to identify diseases and get eco-friendly remedies.",
            upload_leaf_text: "Click or drag leaf image here",
            btn_analyze_leaf: "Analyze Leaf",
            res_disease_name: "Disease Detected",
            res_remedies: "Natural Remedies to Cure",
            res_fertilizers: "Recommended Natural Fertilizers"
        },
        ta: {
            brand: "அக்ரிஸ்மார்ட் (AgriSmart)",
            nav_home: "முகப்பு",
            nav_crop: "பயிர் பரிந்துரை",
            nav_disease: "நோய் கண்டறிதல்",
            logout: "வெளியேறு",
            welcome_title: "அக்ரிஸ்மார்ட்டுக்கு வரவேற்கிறோம்",
            welcome_desc: "உங்கள் அறிவார்ந்த விவசாய உதவியாளர். சிறந்த பயிர்களைக் கண்டறிய மண் வகைகளைக் கணித்து, தாவர நோய்களை AI மூலம் உடனடியாகக் கண்டறியவும்.",
            btn_try_crop: "பயிர் பரிந்துரையை முயற்சிக்கவும்",
            btn_try_disease: "இலையை ஸ்கேன் செய்யவும்",
            crop_heading: "மண் பகுப்பாய்வு மற்றும் பயிர் பரிந்துரை",
            crop_desc: "உங்கள் நிலத்திற்கு ஏற்ற பயிர் பரிந்துரைகளைப் பெற உங்கள் மண்ணின் படத்தைப் பதிவேற்றவும்.",
            upload_soil_text: "மண்ணின் படத்தைப் பதிவேற்றவும்",
            btn_analyze_soil: "மண்ணை பகுப்பாய்வு செய்",
            btn_reset: "மீட்டமை",
            analyzing: "பகுப்பாய்வு நடக்கிறது...",
            res_soil_type: "மண் வகை",
            confidence: "துல்லியம்:",
            res_suitable_crops: "ஏற்ற பயிர்கள்",
            res_harvesting: "அறுவடை முறைகள்",
            disease_heading: "தாவர நோய் கண்டறிதல்",
            disease_desc: "நோய்களைக் கண்டறிந்து இயற்கை தீர்வுகளைப் பெற தாவர இலையின் படத்தைப் பதிவேற்றவும்.",
            upload_leaf_text: "இலையின் படத்தைப் பதிவேற்றவும்",
            btn_analyze_leaf: "இலையை பகுப்பாய்வு செய்",
            res_disease_name: "கண்டறியப்பட்ட நோய்",
            res_remedies: "குணப்படுத்த இயற்கையான தீர்வுகள்",
            res_fertilizers: "பரிந்துரைக்கப்படும் இயற்கை உரங்கள்"
        }
    };

    const langToggle = document.getElementById('language-toggle');
    langToggle.addEventListener('change', (e) => {
        const lang = e.target.value;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (i18n[lang] && i18n[lang][key]) {
                el.innerText = i18n[lang][key];
            }
        });
        
        if (typeof window.renderDiseaseUI === 'function' && !document.getElementById('disease-results').classList.contains('hidden')) {
            window.renderDiseaseUI(lang);
        }
        if (typeof window.renderCropUI === 'function' && !document.getElementById('crop-results').classList.contains('hidden')) {
            window.renderCropUI(lang);
        }
    });

});
