// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract YieldStreamer {
    error ZeroAddress();
    error ZeroAmount();
    error InsufficientBalance();

    IERC20 public immutable token;
    uint256 public constant YIELD_RATE_PER_SECOND = 10;

    // TODO: Add tracking mappings/structs for users here

    mapping(address => uint256) public USER_BALANCE; // track user balance
    mapping(address => uint256) public USER_DEPOSITE_TIME; // track user first deposite time
    mapping(address => uint256) public ACCOMULATED_YIELD; // track earned yeild
    mapping(address => uint256) public PENDING_YIELD; // to check how much new yeild user earn

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event YieldClaimed(address indexed user, uint256 amount);

    constructor(address _token) {
        if (_token == address(0)) revert ZeroAddress();
        token = IERC20(_token);
    }

    function deposit(uint256 amount) external {
        // TODO: Implement logic (Update yield tracking before changing principal balance)

        /** 
        1) Make sure user not deposite 0 amount
        2) If user is despositing again than we have to first calculate it's previous earning 
        3) Track user balance, deposite time 
        4) 
         */

        if (amount == 0) revert ZeroAmount();
        if (USER_BALANCE[msg.sender] > 0) {
            ACCOMULATED_YIELD[msg.sender] += pendingYield(msg.sender);
        }
        USER_BALANCE[msg.sender] += amount;
        USER_DEPOSITE_TIME[msg.sender] = block.timestamp;
        IERC20(token).transferFrom(msg.sender, address(this), amount);

        emit Deposited(msg.sender, amount);
    }

    function pendingYield(address user) public view returns (uint256) {
        // TODO: Calculate linear time delta * YIELD_RATE_PER_SECOND
        /**
         1) Make sure just depositers call that function
         2) return result of earn yeild by multiplying time differnece with yield per second
         */

        if (USER_BALANCE[user] <= 0) revert InsufficientBalance();
        uint256 elapsed_time = block.timestamp - USER_DEPOSITE_TIME[user];
        return elapsed_time * YIELD_RATE_PER_SECOND * USER_BALANCE[user];
    }

    function claimYield() external {
        /**
         1) Make sure depositer call that function
         2) total yeild is calimed by adding accomulated yield with pending yeild
         3) reset all accounting and tranfering token to user and emit event
         */
        if (USER_BALANCE[msg.sender] == 0) revert InsufficientBalance();

        uint256 reward = ACCOMULATED_YIELD[msg.sender] +
            pendingYield(msg.sender);

        ACCOMULATED_YIELD[msg.sender] = 0;

        USER_DEPOSITE_TIME[msg.sender] = block.timestamp;
        token.transfer(msg.sender, reward);

        emit YieldClaimed(msg.sender, reward);
    }

    function withdraw(uint256 amount) external {
        // TODO: Implement logic
        /**
         1)Make sure depositer have enough balance to withdraw
         2) Calculated total earn yeild than substracting it's account balance, reset deposite time
         3) transfer it's token amount to user 
         */
        if (USER_BALANCE[msg.sender] < amount) revert InsufficientBalance();

        ACCOMULATED_YIELD[msg.sender] += pendingYield(msg.sender);

        USER_BALANCE[msg.sender] -= amount;

        USER_DEPOSITE_TIME[msg.sender] = block.timestamp;

        token.transfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }
}
