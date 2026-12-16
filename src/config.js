// Public client settings (same Firebase project and server as openthriftapp.com).
export const FIREBASE = {
  apiKey: 'AIzaSyAD0Snjy7hLm8Xe3EgcdV21Di5NNu1R_Xk',
  authDomain: 'open-thrift-72235.firebaseapp.com',
  projectId: 'open-thrift-72235',
  messagingSenderId: '95060082834',
  appId: '1:95060082834:web:7b0874807d544dc055e64b',
}
export const SITE = 'https://openthriftapp.com'
export const API_URL = `${SITE}/api/fn.php`
export const UPLOAD_URL = `${SITE}/api/upload.php`
// Google Play product ids for token packs (create these in Play Console > Monetize > In-app products).
export const PLAY_SKUS = { starter: 'tokens_5', value: 'tokens_15', pro: 'tokens_30' }
// "Web client ID" from Firebase console > Authentication > Sign-in method > Google > Web SDK configuration.
// Leave empty to hide the Google button until it is set.
export const GOOGLE_WEB_CLIENT_ID = '95060082834-8omvslsc23931pdv8i1vmvoool5t4243.apps.googleusercontent.com'
