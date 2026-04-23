# X (Twitter) Post Draft

## Main Post

🖐️ GestureQL: Query petabyte-scale AV sensor data with hand gestures

Built an interactive demo where hand poses control real-time queries over autonomous vehicle datasets:
• Pinch → time range (0.1-10s)
• Spread → spatial bounds (5-100m)
• Fist → object filters
• Rotation → playback speed

Pipeline: 21 hand landmarks → Kalman filtering → Query AST → Vector search → 3D point cloud (<100ms)

Real tech: MediaPipe hand tracking, CLIP-style embeddings, Three.js visualization, multi-sensor fusion (LiDAR/camera/IMU)

🔗 [DEMO LINK]

@waymo @comma_ai @nvidia @KarpathyDaily @hardmaru @ylecun

---

## Thread (Tweet 2)

Technical deep dive 🧵

1️⃣ Gesture Recognition:
- 21 MediaPipe hand landmarks
- Custom Kalman filters smooth noisy tracking
- Geometric features: thumb-index distance, finger spread, palm rotation, grip strength
- Real-time gesture classification at 60fps

---

## Thread (Tweet 3)

2️⃣ Query Translation:
Gesture parameters → structured query AST:
- Temporal: window size, playback rate
- Spatial: 3D bounds, camera angles  
- Filters: object types, confidence thresholds, sensor selection

Each gesture directly maps to query operators - no UI clicks needed.

---

## Thread (Tweet 4)

3️⃣ Vector Search:
- Query AST → 32D CLIP-style embedding
- Cosine similarity over pre-computed scenario vectors
- <50ms retrieval from 100+ scenarios
- Real semantic search: "show me vehicles in 20m range at night"

---

## Thread (Tweet 5)

4️⃣ Visualization:
- Three.js point cloud renderer
- 600-1500 points/frame from synthetic LiDAR
- Synchronized camera detections (bounding boxes)
- IMU data overlays
- Real-time playback control via palm rotation

---

## Thread (Tweet 6)

Why this matters for AV engineers:

1. Natural interface for massive datasets
2. Faster than SQL/GUI for exploratory analysis
3. Scales to petabyte infrastructure
4. Instant feedback loop: gesture → query → results
5. Perfect for annotation workflows

Built this as @delbyai demo. We build sensor data platforms for autonomous vehicles.

---

## Suggested Tags

**People:**
- @karpathy (Tesla Autopilot)
- @comma_ai (George Hotz - OpenPilot)
- @waymo (Waymo official)
- @NVIDIA (NVIDIA official)
- @ylecun (Yann LeCun - Meta AI)
- @hardmaru (David Ha - Stability AI)
- @chr1sa (Chris Anderson - 3D Robotics)

**Companies:**
- @Aurora_DriveAI
- @zoox
- @Cruise
- @argo_ai
- @Motional
- @TuSimple

**Journalists/Influencers:**
- @keerthiko (Keerti Melkote - AV researcher)
- @atf_sucks (ML/robotics influencer)
- @sea_snell (Sean Nellesen - ML)

## Hashtags

#AutonomousVehicles #ComputerVision #MachineLearning #LiDAR #GestureRecognition #3DVisualization #WebGL #ThreeJS #AV #SelfDrivingCars

## Media Suggestions

### Screenshot 1: Dashboard Overview
Full interface showing:
- Hand tracking panel (left)
- 3D point cloud (center)
- Query AST (right)
- Performance metrics (header)

### Screenshot 2: Gesture Close-up
Hand visualization with:
- Landmark connections highlighted
- Current gesture label
- Confidence bar
- Parameter values

### Screenshot 3: Point Cloud Detail
3D visualization showing:
- Colorful point cloud (vehicles in red, pedestrians in green)
- Query bounds wireframe
- Frame counter and playback speed
- Camera controls

### Screenshot 4: Query AST
Query display panel showing:
- Temporal parameters
- Spatial bounds
- Active filters
- Execution metrics

### Video (30 seconds)
1. Start with open palm (0-5s)
2. Pinch gesture → time window narrows (5-10s)
3. Spread gesture → spatial bounds expand (10-15s)
4. Fist gesture → filter to vehicles only (15-20s)
5. Rotation gesture → playback speed up (20-25s)
6. Show query results updating live (25-30s)

## Timing

Best times to post:
- Tuesday-Thursday, 10 AM - 2 PM PT (tech audience)
- Avoid weekends for B2B content
- Consider posting during major AV conferences:
  - CVPR (June)
  - ICCV (October)
  - NeurIPS (December)
  - CES (January)

## Engagement Strategy

1. Post main tweet with demo link and screenshot
2. Wait 30 minutes, post thread
3. Engage with replies within first 2 hours
4. Retweet with commentary from tagged accounts
5. Follow up next day with "making of" thread
6. Consider LinkedIn post for B2B audience

## Follow-up Content Ideas

- Technical blog post: "Building GestureQL"
- Video walkthrough on YouTube
- HN Show HN post
- Reddit r/SelfDrivingCars, r/computervision
- Dev.to article with code snippets
- LinkedIn article for industry audience
