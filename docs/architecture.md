# 設計方針

## 基本方針

画面とロジックを分離する。

UIを書き換えても処理への影響を最小限にする。

---

## ディレクトリ構成

app/

components/

models/

services/

repositories/

types/

utils/

---

## 各ディレクトリ

### app

画面

### components

共通UI

### models

データ構造

### services

業務ロジック

### repositories

保存・読込

### utils

共通処理

### types

型定義

---

## 保守性

処理は責務ごとに分割し、小さく保守しやすい構成を目指す。