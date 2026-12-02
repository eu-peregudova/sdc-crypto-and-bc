// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

contract CourseMultiSig {
  struct Proposal {
    address payable recipient;
    uint256 amount;
    uint256 approvals;
    bool executed;
  }

  address[] public owners;
  mapping(address => bool) public isOwner;
  uint256 public immutable threshold;

  Proposal[] private proposals;
  mapping(uint256 => mapping(address => bool)) public approved;

  error InvalidThreshold();
  error InvalidOwner(address owner);
  error NotOwner(address caller);
  error InvalidPayment();
  error UnknownProposal(uint256 id);
  error AlreadyExecuted(uint256 id);
  error AlreadyApproved(uint256 id, address owner);
  error NotApproved(uint256 id, address owner);
  error TooFewApprovals(uint256 have, uint256 need);
  error InsufficientBalance(uint256 have, uint256 need);
  error PaymentFailed();

  event Deposited(address indexed sender, uint256 amount);
  event Submitted(
    uint256 indexed id,
    address indexed proposer,
    address indexed recipient,
    uint256 amount
  );
  event Confirmed(uint256 indexed id, address indexed owner);
  event Revoked(uint256 indexed id, address indexed owner);
  event Executed(uint256 indexed id, address indexed executor);

  constructor(address[] memory initialOwners, uint256 required) {
    if (required == 0 || required > initialOwners.length) {
        revert InvalidThreshold();
    }
    for (uint256 i = 0; i < initialOwners.length; ++i) {
        address owner = initialOwners[i];
        if (owner == address(0) || isOwner[owner]) {
            revert InvalidOwner(owner);
        }
        isOwner[owner] = true;
        owners.push(owner);
    }
    threshold = required;
  }

  modifier onlyOwner() {
    if (!isOwner[msg.sender]) revert NotOwner(msg.sender);
    _;
  }

  receive() external payable {
    emit Deposited(msg.sender, msg.value);
  }

  function proposalCount() external view returns (uint256) {
    return proposals.length;
  }

  function getProposal(uint256 id) external view returns (Proposal memory) {
    if (id >= proposals.length) revert UnknownProposal(id);
    return proposals[id];
  }

  function submit(
    address payable recipient,
    uint256 amount
  ) external onlyOwner returns (uint256 id) {
    if (recipient == address(0) || amount == 0) revert InvalidPayment();
    id = proposals.length;
    proposals.push(Proposal(recipient, amount, 0, false));
    emit Submitted(id, msg.sender, recipient, amount);
  }

  function confirm(uint256 id) external onlyOwner {
    Proposal storage p = _pending(id);
    if (approved[id][msg.sender]) revert AlreadyApproved(id, msg.sender);
    approved[id][msg.sender] = true;
    ++p.approvals;
    emit Confirmed(id, msg.sender);
  }

  function revoke(uint256 id) external onlyOwner {
    Proposal storage p = _pending(id);
    if (!approved[id][msg.sender]) revert NotApproved(id, msg.sender);
    approved[id][msg.sender] = false;
    --p.approvals;
    emit Revoked(id, msg.sender);
  }

  function execute(uint256 id) external onlyOwner {
    Proposal storage p = _pending(id);
    if (p.approvals < threshold) {
        revert TooFewApprovals(p.approvals, threshold);
    }
    uint256 balance = address(this).balance;
    if (balance < p.amount) revert InsufficientBalance(balance, p.amount);

    p.executed = true;
    (bool ok, ) = p.recipient.call{value: p.amount}("");
    if (!ok) revert PaymentFailed();

    emit Executed(id, msg.sender);
  }

  function _pending(uint256 id) private view returns (Proposal storage p) {
    if (id >= proposals.length) revert UnknownProposal(id);
    p = proposals[id];
    if (p.executed) revert AlreadyExecuted(id);
  }
}
