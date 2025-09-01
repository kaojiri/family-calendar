# Firebase設定手順

## 1. Firebaseプロジェクトの作成

1. [Firebase Console](https://console.firebase.google.com/)にアクセス
2. 「プロジェクトを追加」をクリック
3. プロジェクト名を入力（例：family-calendar）
4. Googleアナリティクスは無効でOK

## 2. Realtime Databaseの設定

1. 左メニューから「Realtime Database」を選択
2. 「データベースを作成」をクリック
3. 「テストモードで開始」を選択
4. ロケーションを選択（asia-southeast1推奨）

## 3. 設定情報の取得

1. プロジェクト設定（歯車アイコン）をクリック
2. 「全般」タブの「マイアプリ」セクション
3. 「ウェブアプリを追加」をクリック
4. アプリ名を入力
5. 設定情報をコピー

## 4. script.jsの設定更新

```javascript
const firebaseConfig = {
    apiKey: "あなたのAPIキー",
    authDomain: "あなたのプロジェクト.firebaseapp.com",
    databaseURL: "https://あなたのプロジェクト-default-rtdb.firebaseio.com",
    projectId: "あなたのプロジェクト"
};
```

## 5. セキュリティルール（本番環境用）

Realtime Databaseのルールタブで以下を設定：

```json
{
  "rules": {
    "families": {
      "$familyId": {
        ".read": true,
        ".write": true,
        ".validate": "newData.hasChildren(['schedules', 'familyNames'])"
      }
    }
  }
}
```

## 使用方法

1. ファミリーIDを入力（例：yamada-family）
2. 「接続」ボタンをクリック
3. 家族全員が同じファミリーIDを使用
4. リアルタイムで予定が同期される