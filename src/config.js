// frontend/src/config.js

import VoteJson from './abi/Vote.json';

// 배포된 컨트랙트 주소
export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// ABI (스마트 컨트랙트 함수와 이벤트 정의)
export const CONTRACT_ABI = VoteJson.abi;