import mediapipe as mp,cv2,numpy as np,sys,os
from mediapipe.tasks import python as p; from mediapipe.tasks.python import vision as v
D=os.path.dirname(os.path.abspath(__file__))
det=v.FaceLandmarker.create_from_options(v.FaceLandmarkerOptions(base_options=p.BaseOptions(model_asset_path='face.task'),output_face_blendshapes=True,output_facial_transformation_matrixes=True,num_faces=1,min_face_detection_confidence=.2))
def find(im):
    r=det.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks: return None
    h,w=im.shape[:2]; return np.array([[q.x*w,q.y*h,q.z*w] for q in r.face_landmarks[0]]),{b.category_name:b.score for b in r.face_blendshapes[0]},r.facial_transformation_matrixes[0]
