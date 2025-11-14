// frontend/src/VoteApp.js
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./config";

function VoteApp() {
  const [provider, setProvider] = useState(null);
  const [voteContract, setVoteContract] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [account, setAccount] = useState("");
  const [accountsList, setAccountsList] = useState([]);
  const [isLive, setIsLive] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState("");
  const [owner, setOwner] = useState("");

  // 컨트랙트 상태(후보자 목록, 투표 상태)를 다시 불러오는 함수
  const fetchVoteStatus = async (contract) => {
    try {
      const liveStatus = await contract.live();
      setIsLive(liveStatus);

      const count = await contract.getCandidatorsCount();
      let list = [];
      for (let i = 0; i < count; i++) {
        const c = await contract.candidatorList(i);
        list.push(c);
      }
      setCandidates(list);
    } catch (error) {
      console.error("상태를 불러오는 중 오류 발생:", error);
    }
  };

  useEffect(() => {
    async function init() {
      try {
        const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545/");
        setProvider(provider);

        const accounts = await provider.listAccounts();
        setAccountsList(accounts);

        const signer = provider.getSigner(0);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        setVoteContract(contract);
        const currentAccount = await signer.getAddress();
        setAccount(currentAccount);
        
        const contractOwner = await contract.owner();
        setOwner(contractOwner);

        await fetchVoteStatus(contract);

        // ================== 디버깅 로그 추가 ==================
        console.log("--- 디버깅 정보 ---");
        console.log("컨트랙트 소유자 주소 (owner):", contractOwner);
        console.log("현재 연결된 계정 주소 (account):", currentAccount);
        const liveStatus = await contract.live();
        console.log("투표 진행 상태 (isLive):", liveStatus);
        console.log("소유자 계정 일치 여부:", contractOwner.toLowerCase() === currentAccount.toLowerCase());
        console.log("--------------------");
        // ======================================================

      } catch (error) {
        console.error("로컬 블록체인 연결에 실패했습니다.", error);
        alert("로컬 블록체인에 연결할 수 없습니다. Hardhat 노드가 실행 중인지 확인하세요.");
      }
    }
    init();
  }, []);

  const handleAccountChange = async (e) => {
    const selectedAccountAddress = e.target.value;
    const selectedAccountIndex = accountsList.indexOf(selectedAccountAddress);
    
    const signer = provider.getSigner(selectedAccountIndex);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

    setVoteContract(contract);
    setAccount(await signer.getAddress());
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    if (!newCandidateName) return;
    try {
      const tx = await voteContract.addCondidator(newCandidateName);
      await tx.wait();
      setNewCandidateName("");
      await fetchVoteStatus(voteContract);
      alert("후보가 추가되었습니다!");
    } catch (err) {
      console.error(err);
      alert("후보 추가 중 오류 발생");
    }
  };

  const handleFinishVote = async () => {
    try {
      const tx = await voteContract.finishVote();
      await tx.wait();
      await fetchVoteStatus(voteContract);
      alert("투표가 마감되었습니다!");
    } catch (err) {
      console.error(err);
      alert("투표 마감 중 오류 발생");
    }
  };

  const vote = async (index) => {
    try {
      const tx = await voteContract.upVote(index);
      await tx.wait();
      await fetchVoteStatus(voteContract);
      alert("투표 완료!");
    } catch (err) {
      console.error(err);
      alert("오류 발생");
    }
  };

  return (
    <div>
      <h1>Vote DApp</h1>
      <div>
        <label>계정 변경: </label>
        <select value={account} onChange={handleAccountChange}>
          {accountsList.map((acc) => (
            <option key={acc} value={acc}>
              {acc}
            </option>
          ))}
        </select>
      </div>
      <p>연결된 계정: {account}</p>
      <p>투표 상태: {isLive ? "진행중" : "마감"}</p>

      {account.toLowerCase() === owner.toLowerCase() && isLive && (
        <div style={{ border: '1px solid black', padding: '10px', margin: '10px 0' }}>
          <h2>관리자 패널</h2>
          <form onSubmit={handleAddCandidate}>
            <input
              type="text"
              value={newCandidateName}
              onChange={(e) => setNewCandidateName(e.target.value)}
              placeholder="새 후보자 이름"
            />
            <button type="submit">후보 추가</button>
          </form>
          <button onClick={handleFinishVote} style={{ marginTop: '10px' }}>투표 마감</button>
        </div>
      )}

      <h2>후보 목록</h2>
      <ul>
        {candidates.map((candidate, idx) => (
          <li key={idx}>
            {candidate.name} - 득표수: {candidate.upVote.toString()}
            <button onClick={() => vote(idx)} disabled={!isLive} style={{ marginLeft: '10px' }}>
              투표
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default VoteApp;
