const { BaseCheckpointSaver } = require('@langchain/langgraph');
const pool = require('../../../config/db');
const designStudioRepository = require('../design-studio.repository');

class MySQLCheckpointer extends BaseCheckpointSaver {
  constructor(serde) {
    super(serde);
    this.writes = {};
  }

  async _getPendingSends(threadId, checkpointNs, parentCheckpointId) {
    let pendingSends = [];
    if (parentCheckpointId) {
      const key = JSON.stringify([threadId, checkpointNs, parentCheckpointId]);
      const writesForParent = this.writes[key] || {};
      const tasks = Object.values(writesForParent).filter(([_taskId, channel]) => channel === '__pregel_tasks');
      pendingSends = await Promise.all(
        tasks.map(([_taskId, _channel, writes]) => this.serde.loadsTyped('json', writes))
      );
    }
    return pendingSends;
  }

  async getTuple(config) {
    const threadUuid = config.configurable?.thread_id;
    const checkpointId = config.configurable?.checkpoint_id;
    const checkpointNs = config.configurable?.checkpoint_ns || '';

    if (!threadUuid) return undefined;

    // Load thread to resolve internal ID
    const thread = await designStudioRepository.getThreadByUuid(threadUuid);
    if (!thread) return undefined;

    let row;
    if (checkpointId) {
      const sql = 'SELECT * FROM ds_checkpoints WHERE thread_id = ? AND checkpoint_ns = ? AND checkpoint_id = ? LIMIT 1';
      const [rows] = await pool.query(sql, [thread.id, checkpointNs, checkpointId]);
      row = rows[0];
    } else {
      // Get latest checkpoint
      const sql = 'SELECT * FROM ds_checkpoints WHERE thread_id = ? AND checkpoint_ns = ? ORDER BY created_at DESC LIMIT 1';
      const [rows] = await pool.query(sql, [thread.id, checkpointNs]);
      row = rows[0];
    }

    if (!row) return undefined;

    const checkpoint = JSON.parse(row.state_json);
    const outerKey = JSON.stringify([threadUuid, checkpointNs, row.checkpoint_id]);
    const pending_sends = await this._getPendingSends(threadUuid, checkpointNs, row.parent_checkpoint_id);

    const deserializedCheckpoint = {
      ...checkpoint,
      pending_sends
    };

    const pendingWrites = await Promise.all(
      Object.values(this.writes[outerKey] || {}).map(async ([taskId, channel, value]) => {
        return [
          taskId,
          channel,
          await this.serde.loadsTyped('json', value)
        ];
      })
    );

    return {
      config: {
        configurable: {
          thread_id: threadUuid,
          checkpoint_ns: checkpointNs,
          checkpoint_id: row.checkpoint_id
        }
      },
      checkpoint: deserializedCheckpoint,
      metadata: {},
      pendingWrites,
      parentConfig: row.parent_checkpoint_id ? {
        configurable: {
          thread_id: threadUuid,
          checkpoint_ns: checkpointNs,
          checkpoint_id: row.parent_checkpoint_id
        }
      } : undefined
    };
  }

  async put(config, checkpoint, metadata) {
    const threadUuid = config.configurable?.thread_id;
    const checkpointNs = config.configurable?.checkpoint_ns || '';
    const checkpointId = checkpoint.id;
    const parentCheckpointId = config.configurable?.checkpoint_id || checkpoint.parent_id;

    if (!threadUuid) return {};

    // Load thread to resolve internal ID
    const thread = await designStudioRepository.getThreadByUuid(threadUuid);
    if (!thread) {
      throw new Error(`Thread not found for UUID: ${threadUuid}`);
    }

    // Clean pending_sends before saving to database
    const preparedCheckpoint = { ...checkpoint };
    delete preparedCheckpoint.pending_sends;

    // Save using the repository
    await designStudioRepository.saveCheckpoint({
      threadUuid,
      checkpointNs,
      checkpointId,
      parentCheckpointId,
      stateJson: JSON.stringify(preparedCheckpoint)
    });

    return {
      configurable: {
        thread_id: threadUuid,
        checkpoint_ns: checkpointNs,
        checkpoint_id: checkpointId
      }
    };
  }

  async putWrites(config, writes, taskId) {
    const threadId = config.configurable?.thread_id;
    const checkpointNamespace = config.configurable?.checkpoint_ns || '';
    const checkpointId = config.configurable?.checkpoint_id;

    if (threadId === undefined) {
      throw new Error(`Failed to put writes. The passed RunnableConfig is missing a required "thread_id" field in its "configurable" property`);
    }
    if (checkpointId === undefined) {
      throw new Error(`Failed to put writes. The passed RunnableConfig is missing a required "checkpoint_id" field in its "configurable" property.`);
    }

    const outerKey = JSON.stringify([threadId, checkpointNamespace, checkpointId]);
    if (this.writes[outerKey] === undefined) {
      this.writes[outerKey] = {};
    }

    const WRITES_IDX_MAP = {
      __error__: -1,
      __scheduled__: -2,
      __interrupt__: -3,
      __resume__: -4,
    };

    writes.forEach(([channel, value], idx) => {
      const [, serializedValue] = this.serde.dumpsTyped(value);
      const idxValue = WRITES_IDX_MAP[channel] !== undefined ? WRITES_IDX_MAP[channel] : idx;
      const innerKeyStr = `${taskId},${idxValue}`;

      if (idxValue >= 0 && innerKeyStr in this.writes[outerKey]) {
        return;
      }

      this.writes[outerKey][innerKeyStr] = [taskId, channel, serializedValue];
    });
  }

  async *list(config, options, beforeOld) {
    const threadUuid = config.configurable?.thread_id;
    const checkpointNs = config.configurable?.checkpoint_ns || '';
    if (!threadUuid) return;

    const thread = await designStudioRepository.getThreadByUuid(threadUuid);
    if (!thread) return;

    let limit;
    let before;
    if (options && typeof options === 'object') {
      limit = options.limit;
      before = options.before;
    } else {
      limit = options;
      before = beforeOld;
    }

    let sql = 'SELECT * FROM ds_checkpoints WHERE thread_id = ? AND checkpoint_ns = ?';
    const params = [thread.id, checkpointNs];

    if (before?.configurable?.checkpoint_id) {
      // Find the before row to get its created_at
      const [beforeRows] = await pool.query(
        'SELECT created_at FROM ds_checkpoints WHERE thread_id = ? AND checkpoint_ns = ? AND checkpoint_id = ? LIMIT 1',
        [thread.id, checkpointNs, before.configurable.checkpoint_id]
      );
      if (beforeRows[0]) {
        sql += ' AND created_at < ?';
        params.push(beforeRows[0].created_at);
      }
    }

    sql += ' ORDER BY created_at DESC';
    
    if (limit) {
      sql += ' LIMIT ?';
      params.push(limit);
    }

    const [rows] = await pool.query(sql, params);

    for (const row of rows) {
      const checkpoint = JSON.parse(row.state_json);
      const outerKey = JSON.stringify([threadUuid, checkpointNs, row.checkpoint_id]);
      const pending_sends = await this._getPendingSends(threadUuid, checkpointNs, row.parent_checkpoint_id);

      const deserializedCheckpoint = {
        ...checkpoint,
        pending_sends
      };

      const pendingWrites = await Promise.all(
        Object.values(this.writes[outerKey] || {}).map(async ([taskId, channel, value]) => {
          return [
            taskId,
            channel,
            await this.serde.loadsTyped('json', value)
          ];
        })
      );

      yield {
        config: {
          configurable: {
            thread_id: threadUuid,
            checkpoint_ns: checkpointNs,
            checkpoint_id: row.checkpoint_id
          }
        },
        checkpoint: deserializedCheckpoint,
        metadata: {},
        pendingWrites,
        parentConfig: row.parent_checkpoint_id ? {
          configurable: {
            thread_id: threadUuid,
            checkpoint_ns: checkpointNs,
            checkpoint_id: row.parent_checkpoint_id
          }
        } : undefined
      };
    }
  }
}

module.exports = {
  MySQLCheckpointer
};
